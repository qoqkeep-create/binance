from decimal import Decimal
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.test import override_settings
from rest_framework.test import APITestCase

from accounts.mode_settings import equity_stop_loss_amount, update_equity_stop_loss_amount
from api_bindings.models import ApiBinding
from api_bindings.services import build_api_key_fingerprint, get_user_trading_account
from common.binance import BinanceCredentials, BinanceFuturesClient, binance_get_instruments
from common.trading_mode import TradingMode
from common.utils import aes_encrypt
from trading.adapters import trading_adapter
from trading.models import CapitalSweep

User = get_user_model()


class EquityTradingModeTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            email="equity_tester@example.com",
            password="Password123!",
            stop_loss_amount=Decimal("100.00"),
        )
        self.client.force_authenticate(user=self.user)

    def _create_binding(self, *, mode=TradingMode.ORDINARY, key="crypto-key-123456", uid="uid-crypto-1"):
        return ApiBinding.objects.create(
            user=self.user,
            trading_mode=mode,
            api_key=aes_encrypt(key),
            api_key_fingerprint=build_api_key_fingerprint(key),
            secret_key=aes_encrypt("secret-value-123456"),
            passphrase=aes_encrypt(""),
            exchange_account="binance",
            binance_uid=uid,
            alias=f"{mode}-alias",
            status=1,
        )

    def test_equity_binding_rejects_same_api_key_as_ordinary(self):
        self._create_binding(mode=TradingMode.ORDINARY, key="shared-key-123456", uid="uid-1")
        response = self.client.post(
            "/v1/api/bind",
            {
                "api_key": "shared-key-123456",
                "secret_key": "secret-2",
                "passphrase": "",
                "alias": "美股子账户",
                "exchange_account": "binance",
            },
            format="json",
            HTTP_X_TRADING_MODE=TradingMode.EQUITY,
        )
        self.assertEqual(response.status_code, 400)
        body = response.json()
        self.assertNotEqual(body["code"], 200)
        self.assertIn("美股与数字货币不能绑定同一个 API", body["message"])
        self.assertFalse(ApiBinding.objects.filter(user=self.user, trading_mode=TradingMode.EQUITY).exists())

    def test_equity_binding_rejects_same_binance_uid_as_ordinary(self):
        self._create_binding(mode=TradingMode.ORDINARY, key="crypto-key-111111", uid="same-binance-uid")
        with patch(
            "api_bindings.views.validate_binance_binding",
            return_value={"perm": "trade", "label": "sub", "uid": "same-binance-uid"},
        ):
            response = self.client.post(
                "/v1/api/bind",
                {
                    "api_key": "equity-key-222222",
                    "secret_key": "secret-2",
                    "passphrase": "",
                    "alias": "美股子账户",
                    "exchange_account": "binance",
                },
                format="json",
                HTTP_X_TRADING_MODE=TradingMode.EQUITY,
            )
        self.assertEqual(response.status_code, 400)
        body = response.json()
        self.assertNotEqual(body["code"], 200)
        self.assertIn("不能绑定同一个币安账户", body["message"])
        self.assertFalse(ApiBinding.objects.filter(user=self.user, trading_mode=TradingMode.EQUITY).exists())

    def test_equity_binding_accepts_independent_sub_account_and_isolates_settings(self):
        self._create_binding(mode=TradingMode.ORDINARY, key="crypto-key-111111", uid="uid-crypto")
        with patch(
            "api_bindings.views.validate_binance_binding",
            return_value={"perm": "trade", "label": "equity-sub", "uid": "uid-equity"},
        ):
            response = self.client.post(
                "/v1/api/bind",
                {
                    "api_key": "equity-key-222222",
                    "secret_key": "secret-2",
                    "passphrase": "",
                    "alias": "美股子账户",
                    "exchange_account": "binance",
                },
                format="json",
                HTTP_X_TRADING_MODE=TradingMode.EQUITY,
            )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["code"], 200)

        ordinary = get_user_trading_account(self.user, trading_mode=TradingMode.ORDINARY)
        equity = get_user_trading_account(self.user, trading_mode=TradingMode.EQUITY)
        self.assertIsNotNone(ordinary)
        self.assertIsNotNone(equity)
        self.assertNotEqual(ordinary.identity, equity.identity)
        self.assertTrue(equity.identity.startswith("equity:"))

        with patch("accounts.mode_settings.equity_balance", return_value=("2000.00", "2000.00")):
            _msg, state = update_equity_stop_loss_amount(self.user, Decimal("80.00"))
        self.assertEqual(Decimal(str(state["current_amount"])), Decimal("80.00"))
        self.assertEqual(equity_stop_loss_amount(self.user), Decimal("80.00"))
        self.user.refresh_from_db()
        self.assertEqual(self.user.stop_loss_amount, Decimal("100.00"))

    def test_capital_sweep_active_slot_isolated_between_ordinary_and_equity(self):
        s1 = CapitalSweep.objects.create(
            user=self.user,
            trading_mode=TradingMode.ORDINARY,
            amount=Decimal("100"),
            target_balance=Decimal("5000"),
        )
        s2 = CapitalSweep.objects.create(
            user=self.user,
            trading_mode=TradingMode.EQUITY,
            amount=Decimal("200"),
            target_balance=Decimal("5000"),
        )
        self.assertEqual(s1.active_slot, 1)
        self.assertEqual(s2.active_slot, 1)

    def test_instruments_separate_perpetual_and_tradifi_perpetual(self):
        fake_exchange_info = {
            "symbols": [
                {
                    "symbol": "BTCUSDT",
                    "quoteAsset": "USDT",
                    "contractType": "PERPETUAL",
                    "underlyingType": "COIN",
                    "status": "TRADING",
                    "filters": [],
                },
                {
                    "symbol": "NVDAUSDT",
                    "quoteAsset": "USDT",
                    "contractType": "TRADIFI_PERPETUAL",
                    "underlyingType": "EQUITY",
                    "status": "TRADING",
                    "filters": [],
                },
                {
                    "symbol": "XAUUSDT",
                    "quoteAsset": "USDT",
                    "contractType": "TRADIFI_PERPETUAL",
                    "underlyingType": "COMMODITY",
                    "status": "TRADING",
                    "filters": [],
                },
            ]
        }
        with patch("common.binance._public_json_request", return_value=fake_exchange_info):
            crypto_rows = binance_get_instruments(inst_type="SWAP")["data"]
            equity_rows = binance_get_instruments(inst_type="SWAP", contract_type="TRADIFI_PERPETUAL")["data"]
            single_equity = binance_get_instruments(inst_type="SWAP", inst_id="NVDA-USDT-SWAP")["data"]

        self.assertEqual([r["instId"] for r in crypto_rows], ["BTC-USDT-SWAP"])
        self.assertEqual([r["instId"] for r in equity_rows], ["NVDA-USDT-SWAP"])
        self.assertEqual([r["instId"] for r in single_equity], ["NVDA-USDT-SWAP"])

        equity_client = BinanceFuturesClient(BinanceCredentials("k", "s", trading_mode=TradingMode.EQUITY))
        adapter = trading_adapter(TradingMode.EQUITY)
        with patch("common.binance._public_json_request", return_value=fake_exchange_info):
            adapter.validate_entry(equity_client, "NVDA-USDT-SWAP")
            with self.assertRaisesMessage(Exception, "美股永续"):
                adapter.validate_entry(equity_client, "BTC-USDT-SWAP")
