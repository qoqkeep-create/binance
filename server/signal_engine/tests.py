"""EMA 多头回踩信号：规则逻辑与 API 契约测试。"""

from decimal import Decimal
from unittest.mock import patch

from django.core.cache import cache
from django.test import Client, TestCase, override_settings

from signal_engine import ema
from signal_engine.ema import history_scan, pullback_hits, pullback_scan, scan_interval
from market_stream.models import MarketCandle


def trend_rows(count, step, base=100.0):
    rows = []
    # The updated rule requires an observable Supertrend down→up event. Keep a
    # rising EMA structure, add one decisive bearish candle, then recover
    # rapidly; the final pullback remains inside the 60-bar ST window.
    crash_index = max(10, count - 70)
    for i in range(crash_index):
        close = base + i * step
        rows.append((i * 900_000, close - 0.1, close))
    # 0.7 keeps enough EMA alignment after the real down→up flip while the
    # final pullback remains exactly inside the new 60-bar window.
    crash_close = base * 0.7
    rows.append((crash_index * 900_000, crash_close - 1, crash_close))
    for i in range(crash_index + 1, count):
        close = crash_close + (i - crash_index) * max(step, 2.0)
        rows.append((i * 900_000, close - 1, close))
    return rows


def pullback_at(rows, level_period, dip_ratio, close_target=None):
    """最后一根 K 线最低价打穿均线、收盘仍在其上方。返回修改后的 rows。"""
    last = list(rows[-1])
    last[2] = rows[-1][2] if close_target is None else close_target
    rows[-1] = tuple(last)
    # Recompute after setting the trigger close so the synthetic low touches
    # the same EMA value the detector sees at t.
    level = ema.ema([row[2] for row in rows], level_period)[-1]
    last[1] = level * (1 - dip_ratio)
    rows[-1] = tuple(last)
    return rows


def decline_then_rise(decline, rise, base=200.0, step=0.02):
    rows = []
    for i in range(decline):
        close = base - i * step
        rows.append((i * 900_000, close * 0.998, close))
    start = base - decline * step
    for i in range(rise):
        close = start + i * step
        rows.append(((decline + i) * 900_000, close * 0.998, close))
    return rows


class EmaSeriesTests(TestCase):
    def test_ema_length_and_seed(self):
        values = [float(i) for i in range(1, 101)]
        series = ema.ema(values, 21)
        self.assertEqual(len(series), 100 - 21 + 1)
        self.assertAlmostEqual(series[0], sum(values[:21]) / 21)

    def test_ema_tracks_rising_trend(self):
        values = [100.0 + i for i in range(260)]
        e21 = ema.ema(values, 21)
        e55 = ema.ema(values, 55)
        e144 = ema.ema(values, 144)
        self.assertGreater(e21[-1], e55[-1])
        self.assertGreater(e55[-1], e144[-1])


class PullbackScanTests(TestCase):
    def test_trigger_on_pullback_to_ema55(self):
        rows = pullback_at(trend_rows(260, 0.01), ema.MID, 0.001)
        hit = pullback_scan("BTCUSDT", "15m", rows)
        self.assertIsNotNone(hit)
        self.assertEqual(hit["level"], 55)
        self.assertEqual(hit["direction"], "long")
        self.assertEqual(hit["symbol"], "BTCUSDT")

    def test_trigger_on_pullback_to_ema144(self):
        rows = trend_rows(260, 0.01)
        e55_value = ema.ema([row[2] for row in rows], ema.MID)[-1]
        e144_value = ema.ema([row[2] for row in rows], ema.SLOW)[-1]
        # 收盘跌破 EMA55 但仍站在 EMA144 上方：应判为回踩 EMA144
        close = (e55_value + e144_value) / 2
        rows = pullback_at(rows, ema.SLOW, 0.001, close_target=close)
        hit = pullback_scan("BTCUSDT", "15m", rows)
        self.assertIsNotNone(hit)
        self.assertEqual(hit["level"], 144)

    def test_no_trigger_before_30_aligned_bars(self):
        rows = decline_then_rise(decline=235, rise=25)
        rows = pullback_at(rows, ema.MID, 0.001)
        hit = pullback_scan("BTCUSDT", "15m", rows)
        self.assertIsNone(hit)

    def test_no_trigger_when_close_below_level(self):
        rows = trend_rows(260, 0.01)
        e144_value = ema.ema([row[2] for row in rows], ema.SLOW)[-1]
        last = list(rows[-1])
        last[1] = e144_value * 0.99
        last[2] = e144_value * 0.95  # 收盘跌破 EMA144：有效跌破，不算回踩
        rows[-1] = tuple(last)
        hit = pullback_scan("BTCUSDT", "15m", rows)
        self.assertIsNone(hit)

    def test_trigger_only_reports_latest_candle(self):
        rows = pullback_at(trend_rows(260, 0.01), ema.MID, 0.001)
        hit = pullback_scan("ETHUSDT", "1h", rows)
        self.assertIsNotNone(hit)
        self.assertEqual(hit["trigger_time"], rows[-1][0] + ema.INTERVAL_MS["1h"] - 1)


class PullbackHitsTests(TestCase):
    def _dip(self, rows, index, e55, e144):
        """把第 index 根 K 线的最低点打到 EMA55/EMA144 之下，收盘保持在其上方。"""
        last = list(rows[index])
        level = e55[index - ema.MID + 1]
        last[1] = level * 0.999
        if last[2] <= level:
            last[2] = level * 1.001
        rows[index] = tuple(last)

    def test_multiple_hits_with_min_gap(self):
        rows = trend_rows(300, 0.01)
        closes = [row[2] for row in rows]
        e55 = ema.ema(closes, ema.MID)
        # 285 与 290 间隔 5（≥3）都触发；287 与 285 间隔 2（<3）被去重。
        for index in (285, 290):
            self._dip(rows, index, e55, None)
        self._dip(rows, 287, e55, None)
        hits = pullback_hits("BTCUSDT", "15m", rows)
        self.assertEqual(len(hits), 2)
        self.assertTrue(all(h["trigger_time"] for h in hits))
        self.assertEqual(hits[0]["trigger_time"], rows[285][0] + ema.INTERVAL_MS["15m"] - 1)
        self.assertEqual(hits[1]["trigger_time"], rows[290][0] + ema.INTERVAL_MS["15m"] - 1)

    def test_no_hits_before_30_aligned_bars(self):
        rows = decline_then_rise(decline=235, rise=25)
        rows = pullback_at(rows, ema.MID, 0.001)
        hits = pullback_hits("BTCUSDT", "15m", rows)
        self.assertEqual(hits, [])

    def test_effective_break_yields_no_hit(self):
        rows = trend_rows(260, 0.01)
        closes = [row[2] for row in rows]
        e144 = ema.ema(closes, ema.SLOW)
        last = list(rows[-1])
        last[1] = e144[-1] * 0.99
        last[2] = e144[-1] * 0.95
        rows[-1] = tuple(last)
        hits = pullback_hits("BTCUSDT", "15m", rows)
        self.assertEqual(hits, [])

    def test_supertrend_flip_window_is_one_to_sixty_bars_inclusive(self):
        rows = [(index * 900_000, 99.9 + index * 0.1, 100.0 + index * 0.1) for index in range(260)]
        closes = [row[2] for row in rows]
        e55 = ema.ema(closes, ema.MID)
        flip = 198
        directions = ["down"] * flip + ["up"] * (len(rows) - flip)
        with patch("signal_engine.ema._supertrend_directions", return_value=directions):
            for distance in (1, 60):
                candidate = flip + distance
                current = list(rows[candidate])
                current[1] = e55[candidate - ema.MID + 1] * 0.999
                rows[candidate] = tuple(current)
                hits = pullback_hits("BTCUSDT", "15m", rows)
                self.assertTrue(any(hit["trigger_time"] == rows[candidate][0] + ema.INTERVAL_MS["15m"] - 1 for hit in hits))
            candidate = flip + 61
            current = list(rows[candidate])
            current[1] = e55[candidate - ema.MID + 1] * 0.999
            rows[candidate] = tuple(current)
            hits = pullback_hits("BTCUSDT", "15m", rows)
            self.assertFalse(any(hit["trigger_time"] == rows[candidate][0] + ema.INTERVAL_MS["15m"] - 1 for hit in hits))


class HistoryScanTests(TestCase):
    def setUp(self):
        import time

        rows = pullback_at(trend_rows(260, 0.01), ema.MID, 0.001)
        base_open = int(time.time() * 1000) - 260 * 900_000
        MarketCandle.objects.bulk_create([
            MarketCandle(
                symbol="BTCUSDT",
                interval="15m",
                open_time=base_open + i * 900_000,
                close_time=base_open + i * 900_000 + 899_999,
                open_price=Decimal(row[2]),
                high_price=Decimal(row[2]),
                low_price=Decimal(row[1]),
                close_price=Decimal(row[2]),
                volume=Decimal("0"),
                quote_volume=Decimal("0"),
            )
            for i, row in enumerate(rows)
        ])

    def test_history_scan_returns_recent_hit(self):
        hits = history_scan("BTCUSDT", "15m")
        self.assertTrue(hits)
        self.assertEqual(hits[0]["symbol"], "BTCUSDT")
        self.assertEqual(hits[0]["interval"], "15m")

    def test_history_scan_respects_window(self):
        import time

        old = int(time.time() * 1000) - (ema.HISTORY_DAYS + 1) * 86_400_000
        MarketCandle.objects.create(
            symbol="BTCUSDT", interval="15m",
            open_time=old, close_time=old + 899_999,
            open_price=Decimal("100"), high_price=Decimal("100"),
            low_price=Decimal("100"), close_price=Decimal("100"),
            volume=Decimal("0"), quote_volume=Decimal("0"),
        )
        hits = history_scan("BTCUSDT", "15m")
        self.assertTrue(all(h["trigger_time"] >= int(time.time() * 1000) - ema.HISTORY_DAYS * 86_400_000 for h in hits))

    def test_history_scan_unknown_symbol_returns_empty(self):
        self.assertEqual(history_scan("NOPEUSDT", "15m"), [])


class SignalHistoryApiTests(TestCase):
    def setUp(self):
        cache.clear()
        self.client = Client()

    @override_settings(ROOT_URLCONF="riskon.urls_signal")
    def test_history_rejects_bad_symbol(self):
        response = self.client.get("/v1/signal/history", {"symbol": "BTC", "interval": "1h"})
        self.assertEqual(response.status_code, 400)

    @override_settings(ROOT_URLCONF="riskon.urls_signal")
    def test_history_rejects_bad_interval(self):
        response = self.client.get("/v1/signal/history", {"symbol": "BTCUSDT", "interval": "2h"})
        self.assertEqual(response.status_code, 400)

    @override_settings(ROOT_URLCONF="riskon.urls_signal")
    def test_history_returns_envelope(self):
        response = self.client.get("/v1/signal/history", {"symbol": "BTCUSDT", "interval": "1h"})
        self.assertEqual(response.status_code, 200)
        body = response.json()
        self.assertEqual(body["code"], 200)
        self.assertEqual(body["data"]["symbol"], "BTCUSDT")
        self.assertEqual(body["data"]["interval"], "1h")
        self.assertEqual(body["data"]["window_days"], ema.HISTORY_DAYS)
        self.assertEqual(body["data"]["items"], [])


class ScanIntervalTests(TestCase):
    def setUp(self):
        import time
        from market_stream.test_fixtures import publish_fixture_universe

        cache.clear()
        publish_fixture_universe("BTCUSDT")

        rows = pullback_at(trend_rows(260, 0.01), ema.MID, 0.001)
        base_open = int(time.time() * 1000) - 260 * 900_000
        MarketCandle.objects.bulk_create([
            MarketCandle(
                symbol="BTCUSDT",
                interval="15m",
                open_time=base_open + i * 900_000,
                close_time=base_open + i * 900_000 + 899_999,
                open_price=Decimal(row[2]),
                high_price=Decimal(row[2]),
                low_price=Decimal(row[1]),
                close_price=Decimal(row[2]),
                volume=Decimal("0"),
                quote_volume=Decimal("0"),
            )
            for i, row in enumerate(rows)
        ])

    def test_scan_interval_returns_hit(self):
        signals = scan_interval("15m")
        self.assertTrue(any(s["symbol"] == "BTCUSDT" for s in signals))

    def test_scan_omits_old_hit_even_when_ema_warmup_can_still_find_it(self):
        from django.db.models import F

        offset = 5 * 60 * 60 * 1000
        MarketCandle.objects.update(open_time=F("open_time") - offset, close_time=F("close_time") - offset)
        self.assertEqual(scan_interval("15m"), [])
        self.assertTrue(history_scan("BTCUSDT", "15m"))

    def test_scan_interval_keeps_signal_when_latest_candle_lags_clock(self):
        """A one-period collector lag must not shrink the query below 220 bars."""
        MarketCandle.objects.all().delete()
        now = 1_800_000_000_000
        rows = pullback_at(trend_rows(220, 0.01), ema.MID, 0.001)
        base_open = now - (ema.LOOKBACK_BARS + 1) * ema.INTERVAL_MS["15m"]
        MarketCandle.objects.bulk_create([
            MarketCandle(
                symbol="BTCUSDT",
                interval="15m",
                open_time=base_open + i * ema.INTERVAL_MS["15m"],
                close_time=base_open + i * ema.INTERVAL_MS["15m"] + ema.INTERVAL_MS["15m"] - 1,
                open_price=Decimal(row[2]),
                high_price=Decimal(row[2]),
                low_price=Decimal(row[1]),
                close_price=Decimal(row[2]),
                volume=Decimal("0"),
                quote_volume=Decimal("0"),
            )
            for i, row in enumerate(rows)
        ])

        with patch("signal_engine.ema.time.time", return_value=now / 1000):
            signals = scan_interval("15m")
        self.assertTrue(any(s["symbol"] == "BTCUSDT" for s in signals))


class ScanPoolUniverseTests(TestCase):
    def setUp(self):
        import time

        from market_stream.models import MarketCapitalization, MarketSymbol
        from django.utils import timezone

        MarketSymbol.objects.create(symbol="BTCUSDT", quote_asset="USDT")
        MarketSymbol.objects.create(symbol="OUTUSDT", quote_asset="USDT")
        cache.clear()
        MarketCapitalization.objects.create(coins={"BTC": {"market_cap": "1000000"}},
                                            refreshed_at=timezone.now(), universe=["BTCUSDT"])
        rows = pullback_at(trend_rows(260, 0.01), ema.MID, 0.001)
        base_open = int(time.time() * 1000) - 260 * 900_000
        candles = []
        for symbol in ("BTCUSDT", "OUTUSDT"):
            for i, row in enumerate(rows):
                candles.append(MarketCandle(
                    symbol=symbol, interval="15m",
                    open_time=base_open + i * 900_000,
                    close_time=base_open + i * 900_000 + 899_999,
                    open_price=Decimal(row[2]), high_price=Decimal(row[2]),
                    low_price=Decimal(row[1]), close_price=Decimal(row[2]),
                    volume=Decimal("0"), quote_volume=Decimal("0"),
                ))
        MarketCandle.objects.bulk_create(candles)

    def test_all_scope_scan_confined_to_cap_pool(self):
        self.assertEqual(ema._scope_symbols("all"), ["BTCUSDT"])
        signals = scan_interval("15m")
        self.assertTrue(signals)
        self.assertEqual({s["symbol"] for s in signals}, {"BTCUSDT"})

    def test_all_scope_without_directory_leaves_scanning_paused(self):
        from market_stream.models import MarketSymbol
        MarketSymbol.objects.all().delete()
        self.assertEqual(ema._scope_symbols("all"), [])
        symbols = {s["symbol"] for s in scan_interval("15m")}
        self.assertFalse(symbols)


class SignalApiTests(TestCase):
    def setUp(self):
        cache.clear()
        self.client = Client()

    @override_settings(ROOT_URLCONF="riskon.urls_signal")
    def test_list_rejects_unknown_interval(self):
        response = self.client.get("/v1/signal/list", {"interval": "2h"})
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.json()["code"], 400)

    @override_settings(ROOT_URLCONF="riskon.urls_signal")
    def test_list_returns_envelope(self):
        with patch.object(ema, "scan_interval", side_effect=AssertionError("HTTP must not scan the market")):
            response = self.client.get("/v1/signal/list", {"interval": "1h"})
        self.assertEqual(response.status_code, 200)
        body = response.json()
        self.assertEqual(body["code"], 200)
        self.assertEqual(body["data"]["interval"], "1h")
        self.assertEqual(body["data"]["items"], [])
        self.assertNotIn("emaPending", body["data"])

    @override_settings(ROOT_URLCONF="riskon.urls_signal")
    def test_retired_ema_cache_cannot_resurface(self):
        now = 1_800_000_000_000
        boundary = now - 3 * 24 * 60 * 60 * 1000
        rows = [{"trigger_time": t} for t in (now + 1, now, boundary, boundary - 1)]
        with patch("signal_engine.ema.time.time", return_value=now / 1000):
            cache.set(f"{ema.LIST_CACHE_KEY}:1h", rows, timeout=90)
            result = self.client.get("/v1/signal/list", {"interval": "1h"})
        self.assertEqual(result.json()["data"]["items"], [])

    @override_settings(ROOT_URLCONF="riskon.urls_signal")
    def test_put_config_requires_key(self):
        response = self.client.put("/v1/signal/config", data={"scope": "pinned"}, content_type="application/json")
        self.assertEqual(response.status_code, 403)

    @override_settings(ROOT_URLCONF="riskon.urls_signal", SIGNAL_API_KEY="secret-key")
    def test_put_config_with_key_updates_scope(self):
        response = self.client.put(
            "/v1/signal/config",
            data={"scope": "pinned"},
            content_type="application/json",
            HTTP_X_SIGNAL_KEY="secret-key",
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["data"]["scope"], "pinned")
        self.assertEqual(ema.load_config()["scope"], "pinned")

    @override_settings(ROOT_URLCONF="riskon.urls_signal", SIGNAL_API_KEY="secret-key")
    def test_put_config_rejects_invalid_scope(self):
        response = self.client.put(
            "/v1/signal/config",
            data={"scope": "everything"},
            content_type="application/json",
            HTTP_X_SIGNAL_KEY="secret-key",
        )
        self.assertEqual(response.status_code, 400)
