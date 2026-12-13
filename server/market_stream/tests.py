from django.test import SimpleTestCase
from market_stream.core import aggregate_complete, normalize_kline, number, rest_candle


class MarketCoreTests(SimpleTestCase):
    def test_chart_interval_catalog_accepts_all_alternate_periods(self):
        from market_stream.core import INTERVAL_MS
        from market_stream.websocket import validate_subscription
        for interval in ("30m", "2h", "8h", "12h", "16h", "3d", "1w"):
            with self.subTest(interval=interval):
                self.assertIn(interval, INTERVAL_MS)
                channel, filters = validate_subscription({"channel": "market.history", "filters": {"intervals": [interval]}})
                self.assertEqual(filters["intervals"], {interval})

    def test_weekly_and_sixteen_hour_buckets_reject_incomplete_sources(self):
        from market_stream.core import INTERVAL_MS, aggregate_bucket, bucket_open_time
        monday = 345_600_000
        self.assertEqual(bucket_open_time(monday + 6 * 86_400_000, "1w"), monday)
        self.assertEqual(bucket_open_time(monday + INTERVAL_MS["1w"], "1w"), monday + INTERVAL_MS["1w"])
        rows = [{**self.minute(at), "closeTime": at + INTERVAL_MS["8h"] - 1}
                for at in (0, INTERVAL_MS["8h"])]
        result = aggregate_complete(rows, "16h", source_interval="8h")
        self.assertEqual(result["closeTime"], INTERVAL_MS["16h"] - 1)
        self.assertEqual(result["volume"], "0.2")
        self.assertIsNone(aggregate_complete(rows[1:], "16h", source_interval="8h"))
        self.assertIsNone(aggregate_bucket(rows[1:], "16h", source_interval="8h", partial=True))
        forming = aggregate_bucket(rows[:1], "16h", source_interval="8h", partial=True)
        self.assertFalse(forming["closed"])

    def test_forming_bucket_requires_contiguous_source_minutes(self):
        from market_stream.core import aggregate_bucket
        rows = [self.minute(0), self.minute(120_000)]
        rows[-1]["closed"] = False
        self.assertIsNone(aggregate_bucket(rows, "3m", partial=True))
        forming = aggregate_bucket([rows[0], self.minute(60_000), rows[1]], "3m", partial=True)
        self.assertIsNotNone(forming)
        self.assertFalse(forming["closed"])
        self.assertEqual(forming["openTime"], 0)
        self.assertEqual(forming["closePrice"], rows[-1]["closePrice"])

    def test_non_native_statistics_periods_never_schedule_rest(self):
        from market_stream.trading_data import attach, load_series
        from unittest.mock import patch
        with patch("market_stream.repair.schedule") as schedule, patch("market_stream.trading_data.public_request") as request:
            for interval in ("8h", "16h", "3d", "1w"):
                result = {"symbol": "BTCUSDT", "interval": interval, "items": [self.minute(0)]}
                self.assertEqual(attach(result, {"openInterest"}), result)
                load_series(result, "openInterest")
            schedule.assert_not_called()
            request.assert_not_called()

    def test_three_minute_bucket_is_aligned_and_complete(self):
        rows = [self.minute(i * 60000) for i in range(3, 6)]
        result = aggregate_complete(rows[::-1], "3m")
        self.assertEqual(result["openTime"], 180000)
        self.assertEqual(result["closeTime"], 359999)
        self.assertEqual(result["volume"], "0.3")
        self.assertIsNone(aggregate_complete(rows[1:], "3m"))

    def test_three_minute_statistics_do_not_schedule_unsupported_public_requests(self):
        from market_stream.trading_data import attach, load_series
        from unittest.mock import patch
        result = {"symbol": "BTCUSDT", "interval": "3m", "items": [self.minute(0)]}
        with patch("market_stream.repair.schedule") as schedule, patch("market_stream.trading_data.public_request") as request:
            self.assertEqual(attach(result, {"openInterest"}), result)
            load_series(result, "openInterest")
            schedule.assert_not_called()
            request.assert_not_called()

    def minute(self, time):
        return {"symbol": "BTCUSDT", "interval": "1m", "openTime": time,
                "closeTime": time + 59999, "eventTime": time + 60000,
                "openPrice": "100.1", "highPrice": "102", "lowPrice": "99",
                "closePrice": "101", "volume": "0.1", "quoteVolume": "10.01", "closed": True}

    def test_complete_bucket_keeps_decimal_volume(self):
        rows = [self.minute(i * 60000) for i in range(5)]
        result = aggregate_complete(rows[::-1], "5m")
        self.assertEqual(result["volume"], "0.5")
        self.assertEqual(result["quoteVolume"], "50.05")
        self.assertEqual(result["closeTime"], 299999)

    def test_missing_duplicate_and_unclosed_minutes_are_not_completed(self):
        rows = [self.minute(i * 60000) for i in range(5)]
        self.assertIsNone(aggregate_complete(rows[:-1], "5m"))
        self.assertIsNone(aggregate_complete(rows + [rows[0]], "5m"))
        rows[2]["closed"] = False
        self.assertIsNone(aggregate_complete(rows, "5m"))

    def test_mid_bucket_does_not_fabricate_opening_minutes(self):
        self.assertIsNone(aggregate_complete([self.minute(i * 60000) for i in range(1, 6)], "5m"))

    def test_nonfinite_or_negative_prices_rejected(self):
        for value in ("NaN", "Infinity", "-1", None):
            with self.assertRaises(ValueError):
                number(value)

    def test_continuous_event_maps_contract_pair_and_exchange_time(self):
        event = {"ps": "BTCUSDT", "E": 1234, "k": {"i": "1m", "t": 0, "T": 59999,
                 "o": "1", "h": "2", "l": "1", "c": "2", "v": "3", "q": "5", "x": False}}
        result = normalize_kline(event)
        self.assertEqual(result["symbol"], "BTCUSDT")
        self.assertEqual(result["eventTime"], 1234)
        self.assertFalse(result["closed"])

    def test_rest_only_marks_elapsed_candles_closed(self):
        row = [0, "1", "2", "1", "2", "3", 59999, "5"]
        self.assertFalse(rest_candle("BTCUSDT", "1m", row, 1000)["closed"])
        self.assertTrue(rest_candle("BTCUSDT", "1m", row, 60000)["closed"])

from unittest.mock import patch
from django.test import TestCase
from django.core.cache import cache
from market_stream.models import MarketCandle
from market_stream import repair, service


class MarketHistoryTests(TestCase):
    def setUp(self):
        cache.clear()
        notice = patch("market_stream.repair.notify_ready")
        notice.start()
        self.addCleanup(notice.stop)
        # 重聚合会把补好的收盘桶推给实时订阅方；本地无 Redis 总线，测试替身掉。
        publish = patch("market_stream.service.bus.publish_batch")
        publish.start()
        self.addCleanup(publish.stop)

    def rows(self, count=5):
        return [[i*60000, "1", "2", "1", "1.5", "3", i*60000+59999, "4.5"] for i in range(count)]

    def test_weekly_partial_uses_closed_hours_and_current_minutes(self):
        from market_stream.core import INTERVAL_MS
        monday, hour = 345_600_000, INTERVAL_MS["1h"]
        now = monday + 2 * hour + 150_000
        hours = [[at, "100", "102", "99", "101", "1", at + hour - 1, "100"]
                 for at in (monday, monday + hour)]
        minutes = [[at, "101", "103", "100", "102", "0.1", at + 59_999, "10"]
                   for at in (monday + 2 * hour, monday + 2 * hour + 60_000)]
        service.persist([rest_candle("BTCUSDT", "1h", row, now) for row in hours])
        service.persist([rest_candle("BTCUSDT", "1m", row, now) for row in minutes])
        live_at = monday + 2 * hour + 120_000
        cache.set("market:live:BTCUSDT:1m", rest_candle("BTCUSDT", "1m",
            [live_at, "102", "104", "100", "103", "0.1", live_at + 59_999, "10"], now))
        row = service.partial_bucket("BTCUSDT", "1w", now)
        self.assertEqual(row["openTime"], monday)
        self.assertEqual(row["closeTime"], monday + INTERVAL_MS["1w"] - 1)
        self.assertEqual(row["closePrice"], "103")
        self.assertEqual(float(row["volume"]), 2.3)
        self.assertFalse(row["closed"])

    @patch("market_stream.service.time.time", return_value=600)
    @patch("market_stream.service.public_request")
    def test_stale_tail_sync_backfills_bounded_and_heals(self, request, _time):
        service.persist([rest_candle("BTCUSDT", "1m", row, 600000) for row in self.rows()])
        request.return_value = [[540000, "1", "2", "1", "1.5", "3", 599999, "4.5"]]
        # 连续性优先：过期尾根在请求内做一页有界同步补页（timeout=4），立即自愈。
        result = service.load_history("BTCUSDT", "1m", 5)
        request.assert_called_once()
        self.assertEqual(result["lastOpenTime"], 540000)
        self.assertFalse(result["stale"])

    @patch("market_stream.service.time.time", return_value=600)
    @patch("market_stream.service.public_request")
    def test_empty_first_screen_still_sync_backfills(self, request, _time):
        request.return_value = [[540000, "1", "2", "1", "1.5", "3", 599999, "4.5"]]
        result = service.load_history("BTCUSDT", "1m", 5)
        request.assert_called_once()
        self.assertEqual(result["lastOpenTime"], 540000)

    @patch("market_stream.service.time.time", return_value=600)
    @patch("market_stream.service.public_request")
    def test_history_before_is_exclusive_and_does_not_include_live(self, request, _time):
        service.persist([rest_candle("BTCUSDT", "1m", row, 600000) for row in self.rows()])
        cache.set("market:live:BTCUSDT:1m", {"openTime": 600000}, 60)
        result = service.load_history("BTCUSDT", "1m", 2, before=180000)
        self.assertEqual([row["openTime"] for row in result["items"]], [60000, 120000])
        request.assert_not_called()

    def test_snapshot_revision_is_published_only_after_commit(self):
        with self.captureOnCommitCallbacks(execute=True) as callbacks:
            service.persist([rest_candle("BTCUSDT", "1m", self.rows(1)[0], 600000)])
            self.assertIsNone(cache.get("market:revision:BTCUSDT:1m"))
        self.assertEqual(len(callbacks), 1)
        self.assertIsNotNone(cache.get("market:revision:BTCUSDT:1m"))

    def test_duplicate_repair_updates_one_identity(self):
        row = rest_candle("BTCUSDT", "1m", self.rows(1)[0], 600000)
        service.persist([row]); service.persist([row])
        self.assertEqual(MarketCandle.objects.count(), 1)

    @patch("market_stream.service.public_request")
    def test_repair_finds_gap_older_than_latest_500_minutes(self, request):
        def row(at):
            return [at, "1", "2", "1", "1.5", "3", at+59999, "4.5"]
        now = 1000 * 60000
        service.persist([rest_candle("BTCUSDT", "1m", row(at*60000), now) for at in [1, 702, 999]])
        request.return_value = [row(at*60000) for at in range(2, 702)]
        self.assertEqual(service.repair_minute_gaps("BTCUSDT", now=now), 700)
        params = request.call_args.args[1]
        self.assertEqual(params["startTime"], 120000)
        self.assertEqual(params["endTime"], 702*60000-1)
        self.assertEqual(MarketCandle.objects.count(), 703)

    @patch("market_stream.service.public_request")
    def test_recent_gap_repair_heals_minutes_and_reaggregates_parents(self, request):
        def row(at):
            return [at, "1", "2", "1", "1.5", "3", at+59999, "4.5"]
        now = 900 * 60000
        minute = 60000
        # 1m 0..59 与 120..299 已落库；60..119 缺失，导致 1h [60,120) 与
        # 2h [0,120)、4h [0,240) 在收盘边界被跳过。
        service.persist([rest_candle("BTCUSDT", "1m", row(at*minute), now) for at in list(range(0, 60)) + list(range(120, 300))])
        service.persist([rest_candle("BTCUSDT", "1h", [0, "100", "110", "90", "105", "1", 60*minute-1, "100"], now)])
        request.return_value = [row(at*minute) for at in range(60, 120)]
        self.assertEqual(service.repair_recent_minute_gaps("BTCUSDT", now=now), 60)
        params = request.call_args.args[1]
        self.assertEqual(params["startTime"], 60*minute)
        self.assertEqual(params["endTime"], 120*minute-1)
        self.assertEqual(MarketCandle.objects.filter(interval="1m").count(), 300)
        # 补分钟后的父桶被幂等重聚合：1m 源 → 1h，1h 源 → 2h，大桶一次补齐。
        self.assertTrue(MarketCandle.objects.filter(interval="1h", open_time=60*minute).exists())
        self.assertTrue(MarketCandle.objects.filter(interval="2h", open_time=0).exists())
        self.assertTrue(MarketCandle.objects.filter(interval="4h", open_time=0).exists())
        self.assertTrue(MarketCandle.objects.filter(interval="15m", open_time=60*minute).exists())

    @patch("market_stream.service.public_request")
    def test_recent_repair_heals_stale_tail_and_its_parent(self, request):
        def row(at):
            return [at, "1", "2", "1", "1.5", "3", at+59999, "4.5"]
        now = 900 * 60000
        minute = 60000
        service.persist([rest_candle("BTCUSDT", "1m", row(at*minute), now) for at in range(0, 896)])
        request.return_value = [row(at*minute) for at in range(896, 900)]
        self.assertEqual(service.repair_recent_minute_gaps("BTCUSDT", now=now), 4)
        self.assertEqual(MarketCandle.objects.filter(interval="1m").count(), 900)
        self.assertTrue(MarketCandle.objects.filter(interval="15m", open_time=885*minute).exists())

    @patch("market_stream.service.public_request")
    def test_recent_repair_heals_one_bounded_page_per_pass(self, request):
        def row(at):
            return [at, "1", "2", "1", "1.5", "3", at+59999, "4.5"]
        now = 2000 * 60000
        minute = 60000
        # 缺口 601..1899 超出单页上限 1000 分钟；一次调用只补一页，其余留到下一轮。
        service.persist([rest_candle("BTCUSDT", "1m", row(at*minute), now) for at in [600, 1900]])
        request.return_value = [row(at*minute) for at in range(601, 1601)]
        self.assertEqual(service.repair_recent_minute_gaps("BTCUSDT", now=now), 1000)
        params = request.call_args.args[1]
        self.assertEqual(params["endTime"], 1601*minute-1)
        self.assertEqual(MarketCandle.objects.filter(interval="1m").count(), 1002)

    def test_retention_removes_only_expired_candles(self):
        from market_stream.retention import purge_old_candles

        day = 86400000
        rows = self.rows(2)
        service.persist([rest_candle("BTCUSDT", "1m", row, 10*day) for row in rows])
        service.persist([rest_candle("BTCUSDT", "1h", rows[0], 10*day)])
        purge_old_candles(now=10*day, batch_size=1)
        self.assertFalse(MarketCandle.objects.filter(interval="1m").exists())
        self.assertTrue(MarketCandle.objects.filter(interval="1h").exists())


class BackgroundRepairTests(TestCase):
    def setUp(self):
        cache.clear()
        notice = patch("market_stream.repair.notify_ready")
        notice.start()
        self.addCleanup(notice.stop)

    @patch("market_stream.service.public_request", side_effect=TimeoutError("exchange unavailable"))
    def test_empty_read_falls_back_to_the_worker_and_coalesces(self, request):
        from market_stream.models import MarketHistoryTask
        for _ in range(3):
            result = service.load_history("BTCUSDT", "1h", 1500)
            self.assertEqual(result["items"], [])
            self.assertTrue(result["historyPending"])
        self.assertEqual(MarketHistoryTask.objects.count(), 1)
        # The bounded in-request fill is attempted once; its cooldown key
        # coalesces the remaining reads onto the durable repair worker.
        self.assertEqual(request.call_count, 1)

    @patch("market_stream.service.public_request", side_effect=TimeoutError)
    def test_failure_retries_with_backoff_and_expired_lease_recovers(self, request):
        task = repair.schedule("BTCUSDT", "1h")
        self.assertTrue(repair.run_next())
        task.refresh_from_db()
        self.assertEqual(task.attempts, 1)
        self.assertEqual(task.lease_until, 0)
        self.assertFalse(repair.run_next())
        task.due_at = 0
        task.lease_until = 1  # Previous process died after claiming it.
        task.save()
        self.assertTrue(repair.run_next())
        self.assertEqual(request.call_count, 2)

    @patch("market_stream.service.public_request", side_effect=TimeoutError)
    def test_page_polling_does_not_reset_retry_backoff(self, request):
        import time
        task = repair.schedule("BTCUSDT", "1h")
        task.completed_at = time.time() - 100
        task.save()
        repair.run_next()
        task.refresh_from_db()
        due = task.due_at
        service.load_history("BTCUSDT", "1h", 1500)
        task.refresh_from_db()
        self.assertEqual(task.due_at, due)
        self.assertFalse(repair.run_next())

    @patch("market_stream.service.public_request")
    def test_pagination_stops_at_retention_without_exchange_request(self, request):
        repair.schedule("BTCUSDT", "1m", before=1)
        repair.run_next()
        request.assert_not_called()

    @patch("market_stream.service.time.time", return_value=600)
    @patch("market_stream.service.public_request")
    def test_background_repairs_five_minute_internal_gap(self, request, _):
        from market_stream.models import MarketHistoryTask
        def row(at):
            return [at, "1", "2", "1", "1.5", "3", at+299999, "4.5"]
        # A full local tail does not hide an older internal gap.
        service.persist([rest_candle("BTCUSDT", "5m", row(at), 600000) for at in [-300000, 300000]])
        task = repair.schedule("BTCUSDT", "5m", kind="maintenance")
        request.return_value = [row(0)]
        repair.run_next()
        self.assertEqual(request.call_args.args[1]["startTime"], 0)
        self.assertEqual(request.call_args.args[1]["endTime"], 299999)
        self.assertEqual(MarketCandle.objects.count(), 3)

    def test_every_supported_interval_repairs_its_own_gap(self):
        from market_stream.core import INTERVAL_MS, bucket_open_time
        from market_stream.models import MarketHistoryTask
        for interval, width in INTERVAL_MS.items():
            with self.subTest(interval=interval):
                base = bucket_open_time(width * 7, interval)
                now = base + width * 3
                def row(at):
                    return [at, "1", "2", "1", "1.5", "3", at+width-1, "4.5"]
                service.persist([rest_candle("BTCUSDT", interval, row(base + width*i), now) for i in [0, 2]])
                task = MarketHistoryTask(symbol="BTCUSDT", interval=interval, kind="maintenance")
                repaired = [row(base + width)]
                if interval == "16h":
                    repaired = [[at, "1", "2", "1", "1.5", "3", at + width // 2 - 1, "4.5"]
                                for at in (base + width, base + width + width // 2)]
                with patch("market_stream.service.time.time", return_value=now/1000), patch(
                        "market_stream.service.public_request", return_value=repaired) as request:
                    repair.repair_history(task)
                self.assertEqual(request.call_args.args[1]["startTime"], base + width)
                self.assertEqual(request.call_args.args[1]["endTime"], base + width*2-1)
                self.assertEqual(MarketCandle.objects.filter(interval=interval).count(), 3)

    def test_maintenance_fetches_only_missing_tail_and_the_forming_display_bar(self):
        from market_stream.core import INTERVAL_MS, bucket_open_time
        from market_stream.models import MarketHistoryTask
        for interval, missing in [("1m", 1), ("15m", 3), ("1h", 2), ("1d", 1), ("1w", 1), ("16h", 1)]:
            with self.subTest(interval=interval):
                width = INTERVAL_MS[interval]
                source_width = INTERVAL_MS["8h"] if interval == "16h" else width
                current = bucket_open_time(1_800_000_000_000, interval)
                now = current + width * 3 // 4
                latest = current - (missing + 1) * width
                def row(at, step=source_width):
                    return [at, "1", "2", "1", "1.5", "3", at + step - 1, "4.5"]
                service.persist([rest_candle("BTCUSDT", interval, row(latest, width), now)])
                # An overlapping exchange response must not overwrite our established closed row.
                overlap = row(latest)
                overlap[4] = "9"
                request_rows = [overlap, *(row(at) for at in range(latest + width, now + 1, source_width))]
                with patch("market_stream.repair.time.time", return_value=now / 1000), patch(
                    "market_stream.service.public_request", return_value=request_rows
                ) as request:
                    self.assertEqual(repair.repair_history(MarketHistoryTask(symbol="BTCUSDT", interval=interval,
                                                                            kind="maintenance")), (False, 1))
                expected_source_count = (now - (latest + width)) // source_width + 1
                self.assertEqual(request.call_count, 1)
                self.assertEqual(request.call_args.args[1], {
                    "pair": "BTCUSDT", "contractType": "PERPETUAL", "interval": "8h" if interval == "16h" else interval,
                    "startTime": latest + width, "endTime": now, "limit": expected_source_count})
                closed = MarketCandle.objects.filter(symbol="BTCUSDT", interval=interval)
                self.assertEqual(list(closed.order_by("open_time").values_list("open_time",flat=True)),
                                 list(range(latest, current, width)))
                self.assertEqual(float(closed.get(open_time=latest).close_price), 1.5)
                self.assertEqual(cache.get(f"market:live:BTCUSDT:{interval}")["openTime"], current)

    def test_signal_tail_omits_forming_eight_hour_sources_in_both_halves_of_sixteen_hours(self):
        from django.test import override_settings
        from market_stream.core import INTERVAL_MS
        from market_stream.models import MarketHistoryTask
        step = INTERVAL_MS["8h"]
        current = 100 * step
        latest = current - 4 * step
        saved = [latest, "1", "2", "1", "1.5", "3", latest + 2 * step - 1, "4.5"]
        service.persist([rest_candle("BTCUSDT", "16h", saved, current)])
        for now in (current, current + step, current + 2 * step - 1):
            with self.subTest(now=now), override_settings(SIGNAL_MODULE_ONLY=True), patch(
                "market_stream.repair.time.time", return_value=now / 1000
            ), patch("market_stream.service.public_request", return_value=[]) as request:
                self.assertEqual(repair.repair_history(MarketHistoryTask(symbol="BTCUSDT", interval="16h",
                                                                         kind="maintenance")), (False, 60))
                params = request.call_args.args[1]
                self.assertEqual((params["startTime"], params["endTime"], params["limit"], params["interval"]),
                                 (current - 2 * step, current - 1, 2, "8h"))

    def test_cold_or_distant_maintenance_prioritizes_newest_page_and_halted_tail_backs_off(self):
        from market_stream.models import MarketHistoryTask
        width = 60_000
        current = 6000 * width
        latest = current - 2000 * width
        def row(at, close="1.5"):
            return [at, "1", "2", "1", close, "3", at + width - 1, "4.5"]
        task = MarketHistoryTask(symbol="BTCUSDT", interval="1m", kind="maintenance")
        with patch("market_stream.repair.time.time", return_value=(current + 100) / 1000), patch(
            "market_stream.service.public_request", return_value=[row(latest)]
        ) as request:
            self.assertEqual(repair.repair_history(task), (False, 60))
            self.assertEqual(MarketCandle.objects.count(), 1)
            # While suspended, a newest-page read can return only this old row again.
            request.return_value = [row(latest, close="2")]
            self.assertEqual(repair.repair_history(task), (False, 60))
            self.assertEqual(float(MarketCandle.objects.get().close_price), 1.5)
            request.return_value = [row(latest), row(current - width), row(current)]
            self.assertEqual(repair.repair_history(task), (False, 1))
        self.assertEqual(request.call_count, 3)
        for call in request.call_args_list:
            self.assertEqual(call.args[1], {"pair": "BTCUSDT", "contractType": "PERPETUAL", "interval": "1m", "limit": 1500})
        self.assertEqual(list(MarketCandle.objects.order_by("open_time").values_list("open_time", flat=True)),
                         [latest, current - width])

    def test_signal_cold_and_overdue_series_request_latest_closed_warmup_without_lower_bound(self):
        from django.test import override_settings
        from market_stream.core import INTERVAL_MS
        from market_stream.models import MarketHistoryTask
        from signal_engine.constants import WARMUP_BARS
        for interval, source, limit in [("15m", "15m", WARMUP_BARS + 1), ("16h", "8h", 2 * (WARMUP_BARS + 1))]:
            width = INTERVAL_MS[interval]
            current = 2000 * width
            task = MarketHistoryTask(symbol="BTCUSDT", interval=interval, kind="maintenance")
            with self.subTest(interval=interval), override_settings(SIGNAL_MODULE_ONLY=True), patch(
                "market_stream.repair.time.time", return_value=(current + 15000) / 1000
            ), patch("market_stream.service.public_request", return_value=[]) as request:
                for cold in (True, False):
                    if not cold:
                        stamp = current - 730 * width
                        MarketCandle.objects.create(symbol="BTCUSDT", interval=interval, open_time=stamp,
                            close_time=stamp + width - 1, open_price=1, high_price=2, low_price=1,
                            close_price=1, volume=1, quote_volume=1)
                    self.assertEqual(repair.repair_history(task), (False, 60))
                    self.assertEqual(request.call_args.args[1], {"pair": "BTCUSDT", "contractType": "PERPETUAL",
                                     "interval": source, "limit": limit, "endTime": current - 1})
                self.assertEqual(request.call_count, 2)

    def test_legacy_off_grid_row_cannot_mask_last_missing_close(self):
        from market_stream.models import MarketHistoryTask
        width = 60_000
        current = 80 * width
        MarketCandle.objects.create(symbol="BTCUSDT", interval="1m", open_time=current - width // 2,
                                    close_time=current - 1, open_price=1, high_price=2, low_price=1,
                                    close_price=1, volume=1, quote_volume=1)
        task = MarketHistoryTask(symbol="BTCUSDT", interval="1m", kind="maintenance", exhausted=True)
        row = [current - width, "1", "2", "1", "1.5", "3", current - 1, "4.5"]
        with patch("market_stream.repair.time.time", return_value=current / 1000), patch(
            "market_stream.service.public_request", return_value=[row]
        ) as request:
            self.assertEqual(repair.repair_history(task), (False, 1))
            self.assertNotIn("startTime", request.call_args.args[1])
            self.assertEqual(repair.repair_history(task), (True, 60))
            self.assertEqual(request.call_count, 1)
        self.assertTrue(MarketCandle.objects.filter(open_time=current - width).exists())

    def test_forming_response_alone_does_not_report_missing_close_as_repaired(self):
        from market_stream.models import MarketHistoryTask
        width = 60_000
        current = 60 * width
        def row(at):
            return [at, "1", "2", "1", "1.5", "3", at + width - 1, "4.5"]
        service.persist([rest_candle("BTCUSDT", "1m", row(current - 2 * width), current)])
        task = MarketHistoryTask(symbol="BTCUSDT", interval="1m", kind="maintenance")
        with patch("market_stream.repair.time.time", return_value=current / 1000), patch(
            "market_stream.service.public_request", return_value=[row(current)]
        ) as request:
            self.assertEqual(repair.repair_history(task), (False, 60))
            self.assertEqual(cache.get("market:live:BTCUSDT:1m")["openTime"], current)
            self.assertEqual(MarketCandle.objects.count(), 1)
            request.return_value = [row(current-width), row(current)]
            self.assertEqual(repair.repair_history(task), (False, 1))
            self.assertEqual(MarketCandle.objects.count(), 2)

    def test_sixteen_hour_history_uses_bounded_eight_hour_pages(self):
        from market_stream.core import INTERVAL_MS
        from market_stream.models import MarketHistoryTask
        step = INTERVAL_MS["8h"]
        def row(index):
            at = index * step
            return [at, "100", "102", "99", "101", "0.1", at + step - 1, "10"]
        task = MarketHistoryTask(symbol="BTCUSDT", interval="16h")
        with patch("market_stream.service.time.time", return_value=(1600 * step + 1000) / 1000), patch(
                "market_stream.service.public_request", side_effect=[[row(i) for i in range(100, 1600)], [row(98), row(99)]]) as request:
            rows = repair._fetch(task)
        self.assertEqual(request.call_count, 2)
        for call in request.call_args_list:
            self.assertEqual(call.args[1]["interval"], "8h")
            self.assertEqual(call.args[1]["limit"], 1500)
        self.assertEqual(request.call_args.args[1]["endTime"], 100 * step - 1)
        self.assertEqual(len(rows), 751)
        self.assertEqual(float(rows[0]["volume"]), 0.2)
        self.assertTrue(all(row["closed"] for row in rows))

    def test_sixteen_hour_repair_keeps_forming_tail_and_skips_missing_open(self):
        from market_stream.core import INTERVAL_MS
        from market_stream.models import MarketHistoryTask
        step = INTERVAL_MS["8h"]
        def row(index):
            at = index * step
            return [at, "100", "102", "99", "101", "0.1", at + step - 1, "10"]
        with patch("market_stream.service.time.time", return_value=(10 * step + 1000) / 1000), patch(
                "market_stream.service.public_request", return_value=[row(i) for i in (0, 1, 2, 3, 5, 10)]):
            rows = repair._fetch(MarketHistoryTask(symbol="BTCUSDT", interval="16h"))
            self.assertEqual(cache.get("market:live:BTCUSDT:16h")["openTime"], 10 * step)
        self.assertEqual([row["openTime"] for row in rows], [0, 2 * step, 10 * step])
        self.assertFalse(rows[-1]["closed"])

    @patch("market_stream.service.time.time", return_value=600)
    @patch("market_stream.service.public_request", return_value=[])
    def test_new_listing_boundary_does_not_spin_or_wait_forever(self, request, _):
        repair.schedule("NEWUSDT", "1d")
        repair.run_next()
        result = service.load_history("NEWUSDT", "1d", 1500)
        self.assertFalse(result["historyPending"])
        self.assertFalse(result["hasMoreHistory"])
        self.assertFalse(repair.run_next())

    @patch("market_stream.service.time.time", return_value=600)
    @patch("market_stream.service.public_request")
    def test_pagination_fetches_before_exclusive_boundary(self, request, _):
        request.return_value = [[60000, "1", "2", "1", "1.5", "3", 119999, "4.5"]]
        result = service.load_history("BTCUSDT", "1m", 1500, before=120000)
        self.assertTrue(result["historyPending"])
        with self.captureOnCommitCallbacks(execute=True):
            repair.run_next()
        self.assertEqual(request.call_args.args[1]["endTime"], 119999)
        result = service.load_history("BTCUSDT", "1m", 1500, before=120000)
        self.assertEqual([row["openTime"] for row in result["items"]], [60000])
        self.assertFalse(result["historyPending"])

    def test_seed_covers_every_interval_and_removes_delisted_jobs(self):
        from market_stream.models import MarketHistoryTask
        repair.seed(["BTCUSDT", "ETHUSDT"])
        repair.seed(["BTCUSDT"])
        self.assertEqual(set(MarketHistoryTask.objects.values_list("interval", flat=True)), {"1m", "3m", "5m", "15m", "1h", "4h", "1d"})
        self.assertEqual(MarketHistoryTask.objects.count(), 7)

    def test_reseeding_leaves_existing_deadlines_leases_and_priorities_alone(self):
        from django.db import connection
        from django.test.utils import CaptureQueriesContext
        from market_stream.models import MarketHistoryTask
        repair.seed(["BTCUSDT", "ETHUSDT"])
        MarketHistoryTask.objects.filter(interval="1h").update(due_at=123, completed_at=1, priority=8)
        MarketHistoryTask.objects.filter(interval="4h").update(lease_until=999, attempts=2)
        fields = ("key", "due_at", "completed_at", "priority", "lease_until", "attempts")
        expected = set(MarketHistoryTask.objects.values_list(*fields))
        with CaptureQueriesContext(connection) as queries:
            repair.seed(["BTCUSDT", "ETHUSDT"])
        self.assertFalse(any(q["sql"].startswith(("UPDATE", "INSERT")) for q in queries))
        self.assertEqual(set(MarketHistoryTask.objects.values_list(*fields)), expected)

    def test_worker_losing_a_claim_does_not_process_the_same_task(self):
        from django.db.models.query import QuerySet
        from market_stream.models import MarketHistoryTask
        task = repair.schedule("BTCUSDT", "1h")
        original_update = QuerySet.update
        other_lease = 9999999999

        def claim_elsewhere(queryset, **values):
            original_update(MarketHistoryTask.objects.filter(pk=task.pk), lease_until=other_lease)
            return original_update(queryset, **values)

        with patch.object(QuerySet, "update", claim_elsewhere), patch.object(repair, "repair_history") as do_work:
            self.assertTrue(repair.run_next())
            do_work.assert_not_called()
        task.refresh_from_db()
        self.assertEqual(task.lease_until, other_lease)
        self.assertEqual(task.completed_at, 0)

    def test_maintenance_rechecks_new_tail_and_reaudits_an_expanded_prefix(self):
        from django.db import connection
        from django.test.utils import CaptureQueriesContext
        from market_stream.core import INTERVAL_MS
        from market_stream.models import MarketHistoryTask
        width = INTERVAL_MS["1m"]
        task = MarketHistoryTask(symbol="BTCUSDT", interval="1m", kind="maintenance", exhausted=True)

        def store(indices):
            for index in indices:
                at = index * width
                raw = [at, "1", "2", "1", "1.5", "3", at + width - 1, "4.5"]
                service.persist([rest_candle("BTCUSDT", "1m", raw, 1000 * width)])

        store(range(10, 21))
        with patch("market_stream.repair.time.time", return_value=21 * 60):
            repair.repair_history(task)
        with patch("market_stream.repair.time.time", return_value=21 * 60), CaptureQueriesContext(connection) as queries:
            repair.repair_history(task)
        tail_filter = f"{connection.ops.quote_name('open_time')} > {20 * width}"
        self.assertTrue(any(tail_filter in q["sql"] for q in queries))

        store([22])
        with patch("market_stream.repair.time.time", return_value=23 * 60), patch.object(repair, "_fetch", return_value=[]) as fetch:
            repair.repair_history(task)
            fetch.assert_called_once_with(task, start=21 * width, end=22 * width - 1)
        store([8])
        with patch("market_stream.repair.time.time", return_value=23 * 60), patch.object(repair, "_fetch", return_value=[]) as fetch:
            repair.repair_history(task)
            fetch.assert_called_once_with(task, start=9 * width, end=10 * width - 1)

    @patch("market_stream.service.symbols", return_value=["BTCUSDT"])
    def test_prewarm_majors_skips_symbols_outside_the_market_universe(self, symbols):
        from market_stream.collection import COLLECTION_KEY
        from market_stream.models import MarketHistoryTask
        from market_stream.test_fixtures import publish_fixture_universe
        publish_fixture_universe("BTCUSDT")
        cache.set(COLLECTION_KEY, ["BTCUSDT"])
        self.addCleanup(cache.delete, COLLECTION_KEY)
        repair.prewarm_majors(["BTCUSDT", "XAUUSDT", "NVDAUSDT"])
        self.assertEqual(set(MarketHistoryTask.objects.values_list("symbol", flat=True)), {"BTCUSDT"})
        self.assertEqual(MarketHistoryTask.objects.count(), 7)

    @patch("market_stream.trading_data.public_request", side_effect=AssertionError("statistics must not block HTTP"))
    def test_statistics_are_cached_or_queued_without_network(self, request):
        from market_stream import trading_data
        candle = rest_candle("BTCUSDT", "1h", [0, "1", "2", "1", "1.5", "3", 3599999, "4.5"], 3600000)
        snapshot = {"symbol": "BTCUSDT", "interval": "1h", "items": [candle]}
        first = trading_data.attach(snapshot, {"openInterest"})
        self.assertTrue(first["statisticsPending"])
        request.assert_not_called()
        cache.set(trading_data.series_key(snapshot, "openInterest"), [{"timestamp": 0, "sumOpenInterest": "42"}], 30)
        ready = trading_data.attach(snapshot, {"openInterest"})
        self.assertFalse(ready["statisticsPending"])
        self.assertEqual(ready["items"][0]["tradingData"]["openInterest"], 42)
        self.assertNotIn("tradingData", snapshot["items"][0])


class ActiveViewerPriorityTests(TestCase):
    def setUp(self):
        cache.clear()

    def test_active_symbols_from_topics_keeps_only_kline_subscriptions(self):
        from market_stream import fanout
        topics = {
            "integrated:market:v2:market.kline:BTCUSDT:1m",
            "integrated:market:v2:market.kline:ETHUSDT:5m",
            "integrated:market:v2:market.history:BTCUSDT:1h",
            "integrated:market:v2:market.ticker.batch:all:-",
            "integrated:events:v1",
        }
        self.assertEqual(fanout.active_symbols_from_topics(topics), {"BTCUSDT", "ETHUSDT"})

    @patch("market_stream.service.time.time", return_value=1_000_000)
    def test_active_viewed_symbols_reads_window_newest_first(self, _time):
        from unittest.mock import Mock
        from market_stream import bus, service
        client = Mock()
        client.zrevrangebyscore.return_value = [b"SOLUSDT", b"BTCUSDT"]
        with patch.object(bus, "connection", return_value=client):
            self.assertEqual(service.active_viewed_symbols(), ["SOLUSDT", "BTCUSDT"])
        client.zrevrangebyscore.assert_called_once_with(
            bus.ACTIVE_SYMBOLS_KEY, 1_000_000, 1_000_000 - bus.ACTIVE_SYMBOLS_WINDOW)

    def test_active_viewed_symbols_survives_redis_failure(self):
        from market_stream import service
        with patch.object(service.bus, "connection", side_effect=RuntimeError):
            self.assertEqual(service.active_viewed_symbols(), [])

    def test_sweep_batch_leads_viewed_symbols_within_limit(self):
        import asyncio
        from market_stream import service
        from market_stream.collector import MarketCollector
        collector = MarketCollector()
        symbols = sorted(["AAAUSDT", "BBBUSDT", "CCCUSDT", "DDDUSDT", "EEEUSDT", "FFFUSDT"])
        with patch.object(service, "active_viewed_symbols",
                          return_value=["EEEUSDT", "AAAUSDT", "ZZZUSDT"]):
            batch = asyncio.run(collector._sweep_batch(symbols, 0))
        # 活跃品种按最近查看倒序优先，目录外的 ZZZUSDT 被过滤，非活跃按目录顺序补足。
        self.assertEqual(batch[:2], ["EEEUSDT", "AAAUSDT"])
        self.assertEqual(len(batch), 6)
        self.assertEqual(set(batch), set(symbols))

    def test_sweep_batch_respects_size_limit_and_cursor(self):
        import asyncio
        from market_stream import service
        from market_stream.collector import MarketCollector
        collector = MarketCollector()
        symbols = sorted([f"{chr(ord('A') + index)}USDT" for index in range(100)])
        with patch.object(service, "active_viewed_symbols", return_value=["AUSDT", "ZUSDT"]):
            batch = asyncio.run(collector._sweep_batch(symbols, 50))
        self.assertEqual(len(batch), service.GAP_SWEEP_BATCH_SIZE)
        self.assertEqual(batch[0], "AUSDT")
        self.assertEqual(batch[1], "ZUSDT")
        rotated = symbols[50:] + symbols[:50]
        rest = [symbol for symbol in batch[2:] if symbol not in {"AUSDT", "ZUSDT"}]
        self.assertEqual(rest, [symbol for symbol in rotated if symbol not in {"AUSDT", "ZUSDT"}][:38])


class FastHistoryApiTests(TestCase):
    def setUp(self):
        from users.models import User
        from rest_framework.test import APIClient
        cache.clear()
        self.client = APIClient()
        self.client.force_authenticate(User.objects.create_user("history-qa@example.invalid", "test-only-password"))

    @patch("market_stream.service.load_history")
    def test_catalogued_unicode_contract_opens_history_and_subscribes_to_live_chart(self, history):
        from market_stream.bus import subscription_topics
        from market_stream.collection import COLLECTION_KEY
        from market_stream.test_fixtures import publish_fixture_universe
        from market_stream.websocket import validate_subscription
        symbol = "哈基米USDT"
        publish_fixture_universe(symbol)
        cache.set(COLLECTION_KEY, [symbol])
        self.addCleanup(cache.delete, COLLECTION_KEY)
        history.return_value = {"symbol": symbol, "interval": "15m", "items": []}
        result = self.client.get("/api/market/klines", {"symbol": symbol, "interval": "15m"})
        self.assertEqual(result.status_code, 200)
        history.assert_called_once_with(symbol, "15m", 300, None, schedule_repair=True)
        channel, filters = validate_subscription({
            "channel": "market.kline", "filters": {"symbols": [symbol], "intervals": ["15m"]},
        })
        self.assertEqual(subscription_topics({channel: filters}), {f"integrated:market:v2:market.kline:{symbol}:15m"})
        with self.assertRaises(ValueError):
            validate_subscription({"channel": "market.kline", "filters": {"symbols": ["哈:基米USDT"]}})

    @patch("market_stream.service.load_history")
    def test_unicode_contract_still_requires_market_catalog_membership(self, history):
        from market_stream.test_fixtures import publish_fixture_universe
        publish_fixture_universe("BTCUSDT")
        result = self.client.get("/api/market/klines", {"symbol": "哈基米USDT", "interval": "15m"})
        self.assertEqual(result.status_code, 400)
        self.assertEqual(result.data["message"], "交易对不存在或已下架")
        history.assert_not_called()

    @patch("market_stream.service.load_history")
    def test_history_response_leaves_wire_compression_to_the_proxy(self, history):
        from market_stream.core import wire_candle
        from market_stream.test_fixtures import publish_fixture_universe
        publish_fixture_universe("BTCUSDT")
        rows = [wire_candle(rest_candle("BTCUSDT", "1h", [
            i * 3600000, "77793.50", "78000.10", "77000.20", str(77700 + i / 100),
            "1234.56789", (i + 1) * 3600000 - 1, "96000000.12345",
        ], 1500 * 3600000)) for i in range(1500)]
        history.return_value = {"symbol": "BTCUSDT", "interval": "1h", "items": rows,
                                "historyPending": False, "hasMoreHistory": True}
        params = {"symbol": "BTCUSDT", "interval": "1h", "limit": 1500}
        response = self.client.get("/api/market/klines", params, HTTP_ACCEPT_ENCODING="gzip")
        self.assertEqual(response.status_code, 200)
        # nginx owns gzip for /integrated/; the app must not spend the shared
        # sync-view thread compressing ~400 KiB per chart open.
        self.assertNotIn("Content-Encoding", response)
        self.assertIn("history;dur=", response["Server-Timing"])
        self.assertEqual(len(response.data["data"]["items"]), 1500)

    @patch("market_stream.service.public_request", side_effect=TimeoutError("exchange unavailable"))
    def test_api_degrades_to_pending_history_and_reports_timing(self, request):
        from market_stream.test_fixtures import publish_fixture_universe
        publish_fixture_universe("BTCUSDT")
        response = self.client.get("/api/market/klines", {"symbol": "BTCUSDT", "interval": "1h", "limit": 1500})
        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.data["data"]["historyPending"])
        self.assertIn("history;dur=", response["Server-Timing"])
        self.assertEqual(request.call_count, 1)

    @patch("market_stream.service.public_request", side_effect=AssertionError("No exchange I/O in HTTP"))
    def test_cold_universe_returns_retryable_status_without_exchange(self, request):
        response = self.client.get("/api/market/klines", {"symbol": "BTCUSDT"})
        self.assertEqual(response.status_code, 503)
        request.assert_not_called()
