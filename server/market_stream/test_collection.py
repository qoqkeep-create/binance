from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.test import TestCase, override_settings
from rest_framework.test import APIClient

from market_stream import repair
from market_stream.collection import COLLECTION_KEY, collection_symbols, publish_collection
from market_stream.core import PREWARM_INTERVALS
from market_stream.models import MarketHistoryTask, MarketWatchlist
from market_stream.test_fixtures import publish_fixture_universe
from signal_engine.constants import FIRST_TOUCH_TYPE
from web.models import WebSettings
from web.signal_monitor import selected_symbols


@override_settings(SHARED_SIGNAL_ENGINE=True, MARKET_PROVIDER="binance")
class WatchlistCollectionTests(TestCase):
    def setUp(self):
        self.candidates = ["BTCUSDT", "ETHUSDT"] + [f"COIN{i:03d}USDT" for i in range(98)]
        publish_fixture_universe(*self.candidates, "OUTUSDT")
        self.user = get_user_model().objects.create_user(email="watchlist-fixture@example.invalid")
        self.client = APIClient()
        self.client.force_authenticate(self.user)
        self.addCleanup(cache.delete, COLLECTION_KEY)

    def test_add_last_ranked_contract_queues_only_tracked_symbols_and_remove_stops_repair(self):
        added = self.candidates[-1]
        initial = collection_symbols(self.candidates)
        self.assertEqual(initial, ["BTCUSDT", "ETHUSDT"])
        repair.seed(initial)
        reply = self.client.post("/api/market/watchlist", {"symbols": [added]}, format="json")
        self.assertEqual(reply.data["data"]["symbols"], [added])
        self.assertEqual(collection_symbols(self.candidates), [added])
        repair.seed(collection_symbols(self.candidates))
        self.assertEqual(set(MarketHistoryTask.objects.values_list("symbol", "interval")),
                         {(added, interval) for interval in PREWARM_INTERVALS})
        reply = self.client.post("/api/market/watchlist", {"symbols": ["OUTUSDT"]}, format="json")
        self.assertNotEqual(reply.data["code"], 200)
        self.client.post("/api/market/watchlist", {"symbols": []}, format="json")
        repair.seed(collection_symbols(self.candidates))
        self.assertFalse(MarketHistoryTask.objects.exists())

    def test_signal_group_saves_allow_manual_top_hundred_but_ranks_only_self_selected(self):
        watched, monitored, ignored = self.candidates[-3:]
        MarketWatchlist.objects.create(user=self.user, quote_asset="USDT", symbols=[watched])
        prefs = self.client.patch("/api/web/settings", {
            "patch": {"signalSymbolGroups": [
                {"id": "default", "name": "默认分组", "symbols": [monitored]},
                {"id": "custom:paused", "name": "停用", "symbols": [ignored]},
            ]}, "baseVersion": 0,
        }, format="json")
        self.assertEqual(prefs.data["code"], 200)
        self.assertEqual(selected_symbols(universe=self.candidates), [monitored])
        row = WebSettings.objects.get(user=self.user)
        row.settings["signalConfigs"] = {FIRST_TOUCH_TYPE: {"targetGroups": ["default", "top20", "gainers"]}}
        row.save(update_fields=["settings"])
        with patch("web.signal_monitor.service.tickers", return_value=[
            {"symbol": symbol, "priceChangePercent24h": 2} for symbol in self.candidates
        ]):
            self.assertEqual(selected_symbols(universe=self.candidates), [watched, monitored])
            self.assertEqual(collection_symbols(self.candidates), [watched, monitored])

    @patch("market_stream.views.service.load_history", return_value={"items": []})
    def test_untracked_chart_is_read_only_and_a_new_watchlist_symbol_can_fill_immediately(self, history):
        tracked, cold = self.candidates[-2:]
        publish_collection([tracked])
        for symbol, should_repair in ((tracked, True), (cold, False)):
            reply = self.client.get("/api/market/klines", {"symbol": symbol})
            self.assertEqual(reply.status_code, 200)
            history.assert_called_with(symbol, "1h", 300, None, schedule_repair=should_repair)
        self.client.post("/api/market/watchlist", {"symbols": [cold]}, format="json")
        reply = self.client.get("/api/market/klines", {"symbol": cold})
        self.assertEqual(reply.status_code, 200)
        history.assert_called_with(cold, "1h", 300, None, schedule_repair=True)
