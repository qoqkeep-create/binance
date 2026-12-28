"""Mode-specific capabilities; order execution and protection stay shared."""
from decimal import Decimal, ROUND_CEILING

from django.core.cache import cache

from common.binance import BinanceApiError, get_usdt_equity_snapshot, to_symbol
from common.trading_mode import TradingMode, normalize_trading_mode


class OrdinaryTradingAdapter:
    def validate_entry(self, client, symbol):
        from django.conf import settings
        if settings.MARKET_PROVIDER == "bitget":
            from market_stream.catalog import published_universe
            if to_symbol(symbol) not in published_universe():
                raise BinanceApiError("该合约不在当前 Bitget 交易范围内")
        return None

    def filter_symbols(self, client, symbols):
        return symbols

    def capital_precheck(self, user, client, **kwargs):
        from trading.balance_cap import capital_precheck
        return capital_precheck(user, client, **kwargs)


class LeadTradingAdapter:
    def validate_binding(self, client, *, config=None):
        if not client.get_lead_trader_status():
            raise BinanceApiError("该 API 未通过带单员身份校验，请使用带单组合页面创建的 API")
        config = config if config is not None else client.get_account_config(fresh=True)["data"][0]
        if config.get("canTrade") is not True:
            raise BinanceApiError("未确认带单 API 的合约交易权限，请检查权限及 IP 白名单")
        if config.get("multiAssetsMargin") is not False:
            raise BinanceApiError("带单模式仅支持 USDT 单资产保证金，请检查带单组合设置")

    def _symbols(self, client):
        import hashlib
        digest = hashlib.sha256(client.credentials.api_key.encode()).hexdigest()
        key = f"trade:lead:symbols:{digest}"
        symbols = cache.get(key)
        if symbols is None:
            symbols = client.get_lead_symbols()
            cache.set(key, symbols, timeout=60)
        return set(symbols)

    def validate_entry(self, client, symbol):
        if to_symbol(symbol) not in self._symbols(client):
            raise BinanceApiError("该交易对不在当前带单组合的 USDT 交易白名单中")

    def filter_symbols(self, client, symbols):
        allowed = self._symbols(client)
        return [symbol for symbol in symbols if to_symbol(symbol) in allowed]

    def capital_precheck(self, user, client, *, purpose="entry", activity_snapshot=None):
        from accounts.mode_settings import lead_stop_loss_amount
        from trading.balance_cap import load_exchange_activity, retention_threshold
        amount = lead_stop_loss_amount(user)
        if amount <= 0:
            raise BinanceApiError("请先在“我的”中设置带单止损额度")
        activity = activity_snapshot or load_exchange_activity(client)
        if activity.positions:
            return {"status": "not_required", "reason": "has_positions"}
        _, total = get_usdt_equity_snapshot(client, fresh=True)
        balance = Decimal(total)
        lower, upper = amount * Decimal("1.5"), retention_threshold(user)
        if lower <= balance <= upper:
            return {"status": "ready", "trading_mode": "lead"}
        shortfall = max(lower - balance, Decimal("0")).to_integral_value(rounding=ROUND_CEILING)
        excess = max(balance - upper, Decimal("0"))
        message = (
            f"带单组合资金不足，至少需补充 {shortfall} USDT，请在币安“我的带单”页面划入"
            if balance < lower else
            f"带单组合余额超过固定上限 {upper:f} USDT，请在币安“我的带单”页面转出 {excess:f} USDT 后再开仓"
        )
        return {"status": "shortfall" if balance < lower else "normalization_required",
                "trading_mode": "lead", "message": message, "shortfall": str(shortfall),
                "reason": "futures_below_minimum" if balance < lower else "futures_above_maximum"}


class EquityTradingAdapter:
    def validate_binding(self, client, *, config=None):
        config = config if config is not None else client.get_account_config(fresh=True)["data"][0]
        if config.get("canTrade") is not True:
            raise BinanceApiError("未确认美股子账户 API 的合约交易权限，请检查权限及 IP 白名单")
        if config.get("multiAssetsMargin") is not False:
            raise BinanceApiError("美股合约仅支持 USDT 单资产保证金，请关闭联合保证金模式后重试")
        try:
            client.sign_tradfi_agreement()
        except BinanceApiError as exc:
            code = str(getattr(exc, "code", "") or "").strip()
            if code in {"-4411", "-2015", "-1022"}:
                raise BinanceApiError("美股子账户未完成币安 TradFi 永续协议签署或权限不足，请先在币安美股合约页面确认协议后重试", code=code) from exc

    def _symbols(self, client):
        key = "trade:equity:symbols:tradifi"
        symbols = cache.get(key)
        if symbols is None:
            rows = client.get_instruments(inst_type="SWAP", contract_type="TRADIFI_PERPETUAL").get("data") or []
            symbols = sorted({
                to_symbol(str(row.get("instId") or ""))
                for row in rows
                if str(row.get("state") or "live").lower() in {"live", "trading", ""}
                and str(row.get("instId") or "")
            })
            if symbols:
                cache.set(key, symbols, timeout=120)
        return set(symbols or [])

    def validate_entry(self, client, symbol):
        allowed = self._symbols(client)
        if allowed and to_symbol(symbol) not in allowed:
            raise BinanceApiError("该合约不在当前币安美股永续（TRADIFI_PERPETUAL）可交易范围内")

    def filter_symbols(self, client, symbols):
        allowed = self._symbols(client)
        return [symbol for symbol in symbols if to_symbol(symbol) in allowed] if allowed else []

    def capital_precheck(self, user, client, **kwargs):
        from trading.balance_cap import capital_precheck
        return capital_precheck(user, client, **kwargs)


def trading_adapter(mode=TradingMode.ORDINARY):
    normalized = normalize_trading_mode(mode)
    if normalized == TradingMode.LEAD:
        return LeadTradingAdapter()
    if normalized == TradingMode.EQUITY:
        return EquityTradingAdapter()
    return OrdinaryTradingAdapter()
