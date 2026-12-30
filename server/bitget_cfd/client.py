"""Isolated Bitget TradFi (CFD v3) REST client focused on Gold (XAUUSD) and Silver (XAGUSD)."""
from __future__ import annotations

import base64
import hmac
import json
import threading
import time
from dataclasses import dataclass
from decimal import Decimal, InvalidOperation, ROUND_CEILING, ROUND_DOWN, ROUND_HALF_UP
from urllib.parse import urlencode

import requests
from django.core.cache import cache

BASE_URL = "https://api.bitget.com"
GOLD_SYMBOLS = ("XAUUSD", "XAUUSD.s", "XAUUSD.pro")
SILVER_SYMBOLS = ("XAGUSD", "XAGUSD.s", "XAGUSD.pro")
CFD_SYMBOLS = GOLD_SYMBOLS + SILVER_SYMBOLS
NATIVE_INTERVALS = ("1m", "15m", "1h", "4h", "1d")
SUPPORTED_INTERVALS = ("1m", "5m", "15m", "30m", "1h", "2h", "4h", "8h", "12h", "16h", "1d", "3d", "1w")
INTERVAL_MS = {
    "1m": 60_000,
    "5m": 300_000,
    "15m": 900_000,
    "30m": 1_800_000,
    "1h": 3_600_000,
    "2h": 7_200_000,
    "4h": 14_400_000,
    "8h": 28_800_000,
    "12h": 43_200_000,
    "16h": 57_600_000,
    "1d": 86_400_000,
    "3d": 259_200_000,
    "1w": 604_800_000,
}
KLINE_CACHE_TTL = {
    "1m": 3,
    "5m": 6,
    "15m": 8,
    "30m": 12,
    "1h": 20,
    "4h": 30,
    "1d": 45,
}
WRITE_MIN_INTERVAL_SECONDS = 1.12
FUND_CACHE_TTL_SECONDS = 2

_local = threading.local()
_write_locks_guard = threading.Lock()
_write_locks: dict[str, threading.Lock] = {}


class BitgetCfdError(Exception):
    def __init__(self, message: str, *, code: str = "", status_code: int = 400, rate_limited: bool = False):
        super().__init__(message)
        self.message = message
        self.code = code
        self.status_code = status_code
        self.rate_limited = rate_limited


def _session() -> requests.Session:
    if not hasattr(_local, "session"):
        _local.session = requests.Session()
    return _local.session


def _sign(secret: str, message: str) -> str:
    return base64.b64encode(hmac.digest(secret.encode("utf-8"), message.encode("utf-8"), "sha256")).decode("ascii")


def to_decimal(value, default: Decimal | None = None) -> Decimal | None:
    if value in (None, ""):
        return default
    try:
        dec = Decimal(str(value))
        return dec if dec.is_finite() else default
    except (InvalidOperation, ValueError, TypeError):
        return default


def first_present(mapping: dict, *keys, default=None):
    for key in keys:
        if key in mapping and mapping[key] not in (None, ""):
            return mapping[key]
    return default


def precision_from_tick(tick_size: Decimal | None, fallback: int = 2) -> int:
    if tick_size is None or tick_size <= 0:
        return fallback
    exp = tick_size.normalize().as_tuple().exponent
    return max(0, min(6, -exp if isinstance(exp, int) and exp < 0 else 0))


def is_silver_symbol(symbol: str | None) -> bool:
    return bool(symbol and symbol.strip().upper().startswith("XAGUSD"))


def symbol_for_mode(symbol: str | None, account_mode: str = "ecn") -> str:
    base = "XAGUSD" if is_silver_symbol(symbol) else "XAUUSD"
    if account_mode == "zero_fee":
        return f"{base}.s"
    if account_mode == "pro":
        return f"{base}.pro"
    return base


def normalize_gold_symbol(symbol: str | None) -> str:
    raw = (symbol or "XAUUSD").strip()
    if raw in CFD_SYMBOLS:
        return raw
    upper = raw.upper()
    mapping = {
        "XAUUSD": "XAUUSD",
        "XAUUSD.S": "XAUUSD.s",
        "XAUUSD.PRO": "XAUUSD.pro",
        "XAGUSD": "XAGUSD",
        "XAGUSD.S": "XAGUSD.s",
        "XAGUSD.PRO": "XAGUSD.pro",
    }
    if upper in mapping:
        return mapping[upper]
    raise BitgetCfdError(f"当前仅支持 Bitget 金银 TradFi 品种（XAUUSD / XAGUSD 及 .s / .pro），收到：{raw}")


def infer_account_mode(symbol: str) -> str:
    if symbol.endswith(".s"):
        return "zero_fee"
    if symbol.endswith(".pro"):
        return "pro"
    return "ecn"


def _public_get(path: str, params: dict | None = None) -> list | dict:
    clean = {k: str(v) for k, v in (params or {}).items() if v not in (None, "")}
    try:
        resp = _session().get(
            BASE_URL + path,
            params=clean,
            timeout=(4, 10),
            allow_redirects=False,
        )
        body = resp.json()
    except (requests.RequestException, ValueError) as exc:
        raise BitgetCfdError("无法连接 Bitget TradFi 行情服务，请稍后重试", status_code=503) from exc

    code = str(body.get("code", ""))
    if resp.status_code != 200 or code != "00000":
        msg = body.get("msg") or "Bitget 行情请求失败"
        raise BitgetCfdError(f"Bitget 行情异常 ({code}): {msg}", code=code, status_code=502, rate_limited=resp.status_code == 429)
    return body.get("data")


def fetch_gold_ticker(symbol: str = "XAUUSD") -> dict:
    sym = normalize_gold_symbol(symbol)
    cache_key = f"bitget_cfd:ticker:{sym}"
    cached = cache.get(cache_key)
    if cached is not None:
        return cached

    rows = _public_get("/api/v3/cfd/market/tickers", {"symbol": sym})
    if not isinstance(rows, list) or not rows:
        raise BitgetCfdError(f"未获取到 {sym} 实时报价", status_code=502)
    row = rows[0]
    bid = to_decimal(row.get("bid1"))
    ask = to_decimal(row.get("ask1"))
    high = to_decimal(row.get("highPrice"))
    low = to_decimal(row.get("lowPrice"))
    spread = (ask - bid) if (ask is not None and bid is not None) else None
    mid = ((ask + bid) / Decimal("2")) if (ask is not None and bid is not None) else (bid or ask)
    quote_time = int(row.get("quoteTime") or 0)
    now_ms = int(time.time() * 1000)
    # Gold TradFi markets close on weekends & daily rollover (~1h). Flag stale quotes (>5m).
    market_closed = quote_time > 0 and (now_ms - quote_time) > 300_000
    change_ratio = to_decimal(first_present(row, "bidOpenPriceChange", "askOpenPriceChange"))
    change_pct = float(change_ratio * Decimal("100")) if change_ratio is not None else None

    step = Decimal("0.001") if is_silver_symbol(sym) else Decimal("0.01")
    payload = {
        "symbol": sym,
        "accountMode": infer_account_mode(sym),
        "bid": float(bid) if bid is not None else None,
        "ask": float(ask) if ask is not None else None,
        "mid": float(mid.quantize(step, rounding=ROUND_HALF_UP)) if mid is not None else None,
        "spread": float(spread.quantize(step, rounding=ROUND_HALF_UP)) if spread is not None else None,
        "highPrice": float(high) if high is not None else None,
        "lowPrice": float(low) if low is not None else None,
        "changePercent": round(change_pct, 3) if change_pct is not None else None,
        "quoteTime": quote_time,
        "serverTime": now_ms,
        "marketClosed": market_closed,
    }
    cache.set(cache_key, payload, timeout=2)
    return payload


def _fetch_native_candles(symbol: str, interval: str, *, side: str = "buy", limit: int = 200) -> list[dict]:
    """Fetch up to `limit` candles by paginating backwards in 100-bar chunks."""
    width = INTERVAL_MS[interval]
    target = max(1, min(limit, 500))
    pages = min(6, (target + 99) // 100)
    by_time: dict[int, dict] = {}
    end_time: int | None = None

    for _ in range(pages):
        params: dict[str, object] = {
            "symbol": symbol,
            "interval": interval,
            "side": side,
            "limit": min(100, target - len(by_time) + 2),
        }
        if end_time is not None:
            params["endTime"] = end_time
        raw = _public_get("/api/v3/cfd/market/history-candlestick", params)
        if not isinstance(raw, list) or not raw:
            break
        oldest_in_page: int | None = None
        for item in raw:
            if not isinstance(item, list) or len(item) < 5:
                continue
            ts = int(item[0])
            o, h, l, c = float(item[1]), float(item[2]), float(item[3]), float(item[4])
            by_time[ts] = {"openTime": ts, "open": o, "high": h, "low": l, "close": c}
            if oldest_in_page is None or ts < oldest_in_page:
                oldest_in_page = ts
        if len(by_time) >= target or oldest_in_page is None or len(raw) < 100:
            break
        end_time = oldest_in_page - width

    ordered = [by_time[ts] for ts in sorted(by_time)]
    return ordered[-target:]


def aggregate_candles(source_bars: list[dict], target_interval: str) -> list[dict]:
    width = INTERVAL_MS[target_interval]
    buckets: dict[int, dict] = {}
    for bar in sorted(source_bars, key=lambda b: b["openTime"]):
        bucket_ts = (bar["openTime"] // width) * width
        existing = buckets.get(bucket_ts)
        if existing is None:
            buckets[bucket_ts] = {
                "openTime": bucket_ts,
                "open": bar["open"],
                "high": bar["high"],
                "low": bar["low"],
                "close": bar["close"],
            }
        else:
            existing["high"] = max(existing["high"], bar["high"])
            existing["low"] = min(existing["low"], bar["low"])
            existing["close"] = bar["close"]
    return [buckets[ts] for ts in sorted(buckets)]


def fetch_gold_candles(symbol: str = "XAUUSD", interval: str = "15m", *, side: str = "buy", limit: int = 200) -> list[dict]:
    sym = normalize_gold_symbol(symbol)
    if interval not in SUPPORTED_INTERVALS:
        raise BitgetCfdError(f"不支持的周期：{interval}，可选：{', '.join(SUPPORTED_INTERVALS)}")
    side_clean = "sell" if side == "sell" else "buy"
    limit_clean = max(20, min(int(limit or 200), 300))

    cache_key = f"bitget_cfd:klines:{sym}:{interval}:{side_clean}:{limit_clean}"
    cached = cache.get(cache_key)
    if cached is not None:
        return cached

    if interval in NATIVE_INTERVALS:
        bars = _fetch_native_candles(sym, interval, side=side_clean, limit=limit_clean)
    elif interval == "5m":
        src = _fetch_native_candles(sym, "1m", side=side_clean, limit=min(500, limit_clean * 5))
        bars = aggregate_candles(src, "5m")[-limit_clean:]
    elif interval == "30m":
        src = _fetch_native_candles(sym, "15m", side=side_clean, limit=min(500, limit_clean * 2 + 2))
        bars = aggregate_candles(src, "30m")[-limit_clean:]
    else:
        bars = []

    cache.set(cache_key, bars, timeout=KLINE_CACHE_TTL.get(interval, 10))
    return bars


@dataclass(frozen=True)
class BitgetCfdCredentials:
    user_id: int
    api_key: str
    secret_key: str
    passphrase: str


def _acquire_write_slot(user_id: int) -> None:
    """Enforce Bitget CFD's strict 1/sec/UID write rate limit with a 1.12s guard."""
    lock_name = str(user_id)
    with _write_locks_guard:
        lock = _write_locks.setdefault(lock_name, threading.Lock())
    with lock:
        cache_key = f"bitget_cfd:write_next_ts:{user_id}"
        now = time.time()
        next_allowed = cache.get(cache_key) or 0.0
        wait = float(next_allowed) - now
        if wait > 0:
            time.sleep(min(wait, 2.0))
        cache.set(cache_key, time.time() + WRITE_MIN_INTERVAL_SECONDS, timeout=10)


def invalidate_fund_cache(user_id: int) -> None:
    cache.delete(f"bitget_cfd:fund:{user_id}")


class BitgetCfdClient:
    """Authenticated Bitget CFD v3 REST client."""

    def __init__(self, creds: BitgetCfdCredentials):
        if not (creds.api_key and creds.secret_key and creds.passphrase):
            raise BitgetCfdError("Bitget API Key、Secret 和 Passphrase 均不能为空")
        self.creds = creds

    def call(self, path: str, params: dict | None = None, *, write: bool = False):
        if not path.startswith("/api/v3/cfd/"):
            raise BitgetCfdError(f"非法的 Bitget CFD 接口路径：{path}")
        if write:
            _acquire_write_slot(self.creds.user_id)

        clean = {k: str(v) for k, v in (params or {}).items() if v not in (None, "")}
        method = "POST" if write else "GET"
        target = path if write or not clean else path + "?" + urlencode(sorted(clean.items()))
        body = json.dumps(clean, separators=(",", ":")) if write else ""
        stamp = str(int(time.time() * 1000))
        headers = {
            "ACCESS-KEY": self.creds.api_key,
            "ACCESS-PASSPHRASE": self.creds.passphrase,
            "ACCESS-TIMESTAMP": stamp,
            "Content-Type": "application/json",
            "ACCESS-SIGN": _sign(self.creds.secret_key, stamp + method + target + body),
        }
        try:
            resp = _session().request(
                method,
                BASE_URL + target,
                data=body or None,
                headers=headers,
                timeout=(4, 12),
                allow_redirects=False,
            )
            data = resp.json()
        except (requests.RequestException, ValueError) as exc:
            raise BitgetCfdError("Bitget TradFi 接口网络异常，请核对最新持仓状态", status_code=503) from exc

        code = str(data.get("code", ""))
        if resp.status_code != 200 or code != "00000":
            msg = str(data.get("msg") or "Bitget CFD 请求失败")
            if code in {"40006", "40009", "40012", "40014", "40018", "40036", "40037", "40038"}:
                raise BitgetCfdError(f"Bitget API 鉴权或权限校验失败 ({code})：{msg}", code=code, status_code=401)
            if resp.status_code == 429 or code == "429":
                raise BitgetCfdError("触发 Bitget CFD 限频，请稍候 1 秒再试", code=code, status_code=429, rate_limited=True)
            raise BitgetCfdError(f"Bitget CFD 错误 ({code})：{msg}", code=code, status_code=400)
        if write:
            invalidate_fund_cache(self.creds.user_id)
        return data.get("data")

    def get_instruments(self, symbol: str | None = None) -> list[dict]:
        data = self.call("/api/v3/cfd/account/instruments", {"symbol": symbol} if symbol else None, write=False)
        return data if isinstance(data, list) else ([data] if isinstance(data, dict) else [])

    def detect_instrument(self, base_symbol: str = "XAUUSD") -> dict:
        """Query CFD instruments and auto-detect the account's Gold (XAUUSD*) or Silver (XAGUSD*) contract."""
        silver = is_silver_symbol(base_symbol)
        candidates = SILVER_SYMBOLS if silver else GOLD_SYMBOLS
        prefix = "XAGUSD" if silver else "XAUUSD"
        rows = self.get_instruments()
        matched_row = None
        for candidate in candidates:
            for item in rows:
                if isinstance(item, dict) and str(item.get("symbol", "")).strip() == candidate:
                    matched_row = item
                    break
            if matched_row is not None:
                break
        if matched_row is None:
            for item in rows:
                sym = str(item.get("symbol", "")).strip()
                cat = str(item.get("symbolCategory", "")).strip().upper()
                if sym.upper().startswith(prefix) or cat == prefix:
                    matched_row = item
                    break
        if matched_row is None:
            label = "白银（XAGUSD）" if silver else "黄金（XAUUSD）"
            raise BitgetCfdError(f"当前 Bitget 账号下未找到{label} CFD 品种，请确认已在 Bitget 开通 TradFi 账户")

        default_tick = Decimal("0.001") if silver else Decimal("0.01")
        default_contract = Decimal("5000") if silver else Decimal("100")
        default_precision = 3 if silver else 2

        sym = str(matched_row.get("symbol", prefix)).strip()
        tick_size = to_decimal(first_present(matched_row, "tickSize", "priceStep"), default=default_tick)
        tick_value = to_decimal(first_present(matched_row, "tickValue"), default=None)
        explicit_contract = to_decimal(
            first_present(matched_row, "contractSize", "sizeMultiplier", "lotSize", "unitSize"),
            default=None,
        )
        if explicit_contract is not None and explicit_contract > 0:
            contract_size = explicit_contract
        elif tick_value is not None and tick_size is not None and tick_size > 0:
            # Standard MT5/CFD relation: tickValue = contractSize * tickSize (e.g., 1 / 0.01 = 100 oz/lot)
            contract_size = (tick_value / tick_size).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
        else:
            contract_size = default_contract

        min_qty = to_decimal(
            first_present(matched_row, "minVolume", "minOrderQty", "minTradeNum", "minQty", "minLot"),
            default=Decimal("0.01"),
        )
        max_qty = to_decimal(
            first_present(matched_row, "maxVolume", "maxOrderQty", "maxTradeNum", "maxQty", "maxLot"),
            default=Decimal("100"),
        )
        qty_step = to_decimal(
            first_present(matched_row, "stepVolume", "qtyStep", "sizeStep", "lotStep", "volumeStep", "minVolume"),
            default=Decimal("0.01"),
        )
        price_precision_raw = first_present(matched_row, "pricePlace", "pricePrecision", "digits")
        try:
            price_precision = (
                int(price_precision_raw)
                if price_precision_raw is not None
                else precision_from_tick(tick_size, fallback=default_precision)
            )
        except (TypeError, ValueError):
            price_precision = precision_from_tick(tick_size, fallback=default_precision)

        return {
            "symbol": sym,
            "accountMode": infer_account_mode(sym),
            "contractSize": str(contract_size),
            "minQty": str(min_qty),
            "maxQty": str(max_qty),
            "qtyStep": str(qty_step),
            "tickSize": str(tick_size),
            "tickValue": str(tick_value) if tick_value is not None else str((contract_size * tick_size).quantize(Decimal("0.01"))),
            "pricePrecision": max(0, min(6, price_precision)),
            "leverage": str(first_present(matched_row, "leverage", "maxLeverage", default="")),
            "commissionType": str(first_present(matched_row, "commissionType", default="")),
            "commissionRate": str(first_present(matched_row, "commissionRate", default="")),
            "tradeTime": str(first_present(matched_row, "tradeTime", default="")),
            "currentTimezone": str(first_present(matched_row, "currentTimezone", default="")),
            "priceCurrency": str(first_present(matched_row, "priceCurrency", default="USD")),
            "raw": matched_row,
        }

    def detect_gold_instrument(self) -> dict:
        """Query CFD instruments and auto-detect the account's XAUUSD / .s / .pro contract."""
        return self.detect_instrument("XAUUSD")

    def get_fund_detail(self, *, use_cache: bool = True) -> dict:
        cache_key = f"bitget_cfd:fund:{self.creds.user_id}"
        if use_cache:
            cached = cache.get(cache_key)
            if cached is not None:
                return cached

        raw = self.call("/api/v3/cfd/account/fund-detail", write=False)
        row = raw[0] if isinstance(raw, list) and raw else (raw if isinstance(raw, dict) else {})
        parsed = {
            "balance": str(first_present(row, "balance", "accountBalance", "walletBalance", default="0")),
            "equity": str(first_present(row, "equity", "accountEquity", "netEquity", default="0")),
            "available": str(first_present(row, "marginFree", "freeMargin", "available", "availableMargin", default="0")),
            "marginUsed": str(first_present(row, "marginUsed", "usedMargin", "occupiedMargin", default="0")),
            "unrealizedPnl": str(first_present(row, "pnl", "unrealizedPL", "unrealizedPnl", "floatingPnl", "profit", default="0")),
            "marginLevel": str(first_present(row, "marginLevel", "marginRatio", "riskRate", default="")),
            "marginCall": str(first_present(row, "marginCall", default="")),
            "marginStopOut": str(first_present(row, "marginStopOut", default="")),
            "credit": str(first_present(row, "credit", default="0")),
            "frozen": str(first_present(row, "frozen", default="0")),
            "leverage": str(first_present(row, "leverage", "lever", default="")),
            "swap": str(first_present(row, "swap", "overnightFee", default="0")),
            "status": str(first_present(row, "status", default="normal")),
            "currency": str(first_present(row, "currency", "coin", "marginCoin", default="USD")),
            "raw": row,
        }
        cache.set(cache_key, parsed, timeout=FUND_CACHE_TTL_SECONDS)
        return parsed

    def get_positions(self, symbol: str | None = None) -> list[dict]:
        raw = self.call("/api/v3/cfd/trade/current-positions", {"symbol": symbol} if symbol else None, write=False)
        rows = raw if isinstance(raw, list) else ([raw] if isinstance(raw, dict) and raw else [])
        normalized = []
        for item in rows:
            if not isinstance(item, dict):
                continue
            sym = str(first_present(item, "symbol", default=""))
            if symbol and sym and sym != symbol:
                continue
            pos_id = str(first_present(item, "positionId", "orderId", "id", default=""))
            normalized.append({
                "positionId": pos_id,
                "orderId": str(first_present(item, "orderId", "positionId", "id", default=pos_id)),
                "symbol": sym or (symbol or "XAUUSD"),
                "side": str(first_present(item, "side", "holdSide", "direction", default="")).lower(),
                "qty": str(first_present(item, "qty", "volume", "size", "holdVol", "available", default="0")),
                "openPrice": str(first_present(item, "openPrice", "openPriceAvg", "avgOpenPrice", "entryPrice", default="0")),
                "currentPrice": str(first_present(item, "currentPrice", "markPrice", "marketPrice", default="")),
                "unrealizedPnl": str(first_present(item, "pnl", "unrealizedPL", "unrealizedPnl", "profit", "floatingPnl", default="")),
                "stopLoss": str(first_present(item, "stopLoss", "slPrice", "stopLossPrice", default="")),
                "takeProfit": str(first_present(item, "takeProfit", "tpPrice", "takeProfitPrice", default="")),
                "margin": str(first_present(item, "margin", "marginUsed", "marginSize", "usedMargin", default="")),
                "swap": str(first_present(item, "swap", "overnightFee", default="0")),
                "openTime": str(first_present(item, "openTime", "cTime", "createTime", default="")),
                "raw": item,
            })
        return normalized

    def get_unfilled_orders(self, symbol: str | None = None) -> list[dict]:
        raw = self.call("/api/v3/cfd/trade/unfilled-order", {"symbol": symbol} if symbol else None, write=False)
        rows = raw if isinstance(raw, list) else ([raw] if isinstance(raw, dict) and raw else [])
        normalized = []
        for item in rows:
            if not isinstance(item, dict):
                continue
            sym = str(first_present(item, "symbol", default=""))
            if symbol and sym and sym != symbol:
                continue
            normalized.append({
                "orderId": str(first_present(item, "orderId", "id", default="")),
                "symbol": sym or (symbol or "XAUUSD"),
                "side": str(first_present(item, "side", default="")).lower(),
                "orderType": str(first_present(item, "orderType", "type", default="limit")).lower(),
                "qty": str(first_present(item, "qty", "volume", "size", default="0")),
                "price": str(first_present(item, "price", default="0")),
                "stopLoss": str(first_present(item, "stopLoss", "slPrice", default="")),
                "takeProfit": str(first_present(item, "takeProfit", "tpPrice", default="")),
                "createTime": str(first_present(item, "cTime", "createTime", "orderTime", default="")),
                "raw": item,
            })
        return normalized

    def get_history_orders(self, symbol: str | None = None, limit: int = 30) -> list[dict]:
        params: dict[str, object] = {"limit": max(1, min(limit, 100))}
        if symbol:
            params["symbol"] = symbol
        raw = self.call("/api/v3/cfd/trade/history-order", params, write=False)
        rows = raw if isinstance(raw, list) else ([raw] if isinstance(raw, dict) and raw else [])
        normalized = []
        for item in rows[:limit]:
            if not isinstance(item, dict):
                continue
            normalized.append({
                "orderId": str(first_present(item, "orderId", "id", default="")),
                "symbol": str(first_present(item, "symbol", default=symbol or "XAUUSD")),
                "side": str(first_present(item, "side", default="")).lower(),
                "orderType": str(first_present(item, "orderType", "type", default="")).lower(),
                "qty": str(first_present(item, "qty", "volume", "size", "filledQty", default="0")),
                "price": str(first_present(item, "avgPrice", "fillPrice", "price", default="0")),
                "pnl": str(first_present(item, "pnl", "realizedPL", "profit", default="")),
                "status": str(first_present(item, "status", "state", default="")),
                "time": str(first_present(item, "uTime", "cTime", "updateTime", "createTime", default="")),
            })
        return normalized

    def place_order(
        self,
        *,
        symbol: str,
        order_type: str,
        side: str,
        qty: str,
        price: str | None = None,
        stop_loss: str | None = None,
        take_profit: str | None = None,
    ):
        payload: dict[str, object] = {
            "symbol": symbol,
            "orderType": order_type,
            "side": side,
            "qty": qty,
        }
        if order_type == "limit" and price:
            payload["price"] = price
        if stop_loss:
            payload["stopLoss"] = stop_loss
        if take_profit:
            payload["takeProfit"] = take_profit
        return self.call("/api/v3/cfd/trade/place-order", payload, write=True)

    def modify_order(
        self,
        *,
        order_id: str,
        price: str | None = None,
        qty: str | None = None,
        stop_loss: str | None = None,
        take_profit: str | None = None,
    ):
        """Bitget CFD v3 modify-order always requires `orderId`."""
        payload: dict[str, object] = {"orderId": order_id}
        if price:
            payload["price"] = price
        if qty:
            payload["qty"] = qty
        if stop_loss is not None and stop_loss != "":
            payload["stopLoss"] = stop_loss
        if take_profit is not None and take_profit != "":
            payload["takeProfit"] = take_profit
        return self.call("/api/v3/cfd/trade/modify-order", payload, write=True)

    def cancel_order(self, order_id: str):
        return self.call("/api/v3/cfd/trade/cancel-order", {"orderId": order_id}, write=True)

    def cancel_all_orders(self, symbol: str | None = None):
        payload = {"symbol": symbol} if symbol else {}
        return self.call("/api/v3/cfd/trade/cancel-all", payload, write=True)

    def close_position(self, *, position_id: str, qty: str):
        """Bitget CFD v3 close-positions requires both `positionId` and `qty`."""
        return self.call(
            "/api/v3/cfd/trade/close-positions",
            {"positionId": position_id, "qty": qty},
            write=True,
        )

    def close_all_positions(self, symbol: str | None = None):
        payload = {"symbol": symbol} if symbol else {}
        return self.call("/api/v3/cfd/trade/close-all-positions", payload, write=True)


def quantize_price(value: Decimal, precision: int = 2) -> Decimal:
    step = Decimal("1").scaleb(-max(0, precision))
    return value.quantize(step, rounding=ROUND_HALF_UP)


def quantize_qty(value: Decimal, step: Decimal, *, rounding=ROUND_DOWN) -> Decimal:
    if step <= 0:
        step = Decimal("0.01")
    units = (value / step).to_integral_value(rounding=rounding)
    return (units * step).quantize(step)


def calculate_gold_dual_sizing(
    *,
    entry_price: Decimal,
    stop_loss: Decimal,
    take_profit: Decimal | None,
    risk_amount_usd: Decimal,
    contract_size: Decimal = Decimal("100"),
    min_qty: Decimal = Decimal("0.01"),
    max_qty: Decimal = Decimal("100"),
    qty_step: Decimal = Decimal("0.01"),
    price_precision: int = 2,
    leverage: Decimal | None = None,
    commission_type: str = "",
    commission_rate: Decimal | None = None,
    available_margin_usd: Decimal | None = None,
) -> dict:
    """Auto-infer buy/sell from entry vs stop_loss and compute both conservative (<= risk)
    and aggressive (> risk) lot options so the trader chooses directly."""
    if entry_price <= 0:
        raise BitgetCfdError("入场价格必须大于 0")
    if stop_loss <= 0:
        raise BitgetCfdError("止损价格必须大于 0")

    entry_q = quantize_price(entry_price, price_precision)
    sl_q = quantize_price(stop_loss, price_precision)
    if sl_q == entry_q:
        raise BitgetCfdError("止损价不能等于入场价")

    side = "buy" if sl_q < entry_q else "sell"
    tp_q = quantize_price(take_profit, price_precision) if take_profit is not None else None
    if tp_q is not None:
        if side == "buy" and tp_q <= entry_q:
            raise BitgetCfdError("做多止盈价必须高于入场价")
        if side == "sell" and tp_q >= entry_q:
            raise BitgetCfdError("做空止盈价必须低于入场价")

    if risk_amount_usd <= 0:
        raise BitgetCfdError("单笔风险金额必须大于 0")

    stop_distance = abs(entry_q - sl_q)
    risk_per_lot = stop_distance * contract_size
    if risk_per_lot <= 0:
        raise BitgetCfdError("止损距离过小，无法计算手数")

    raw_lots = risk_amount_usd / risk_per_lot
    floor_qty = quantize_qty(raw_lots, qty_step, rounding=ROUND_DOWN)
    ceil_qty = quantize_qty(raw_lots, qty_step, rounding=ROUND_CEILING)
    # Guarantee aggressive option is strictly > preset risk when floor == ceil (exact hit)
    if ceil_qty <= floor_qty:
        ceil_qty = quantize_qty(floor_qty + qty_step, qty_step, rounding=ROUND_DOWN)
    if ceil_qty < min_qty:
        ceil_qty = min_qty
    if ceil_qty > max_qty:
        ceil_qty = quantize_qty(max_qty, qty_step, rounding=ROUND_DOWN)

    def build_variant(qty_val: Decimal | None, label: str):
        if qty_val is None or qty_val < min_qty:
            return {
                "variant": label,
                "available": False,
                "reason": f"小于最小手数 {min_qty}",
                "qty": None,
                "ounces": None,
                "actualRiskUsd": None,
                "expectedProfitUsd": None,
                "notionalUsd": None,
                "estimatedMarginUsd": None,
                "marginSufficient": False,
                "estimatedCommissionUsd": None,
            }
        capped = min(qty_val, quantize_qty(max_qty, qty_step, rounding=ROUND_DOWN))
        oz = capped * contract_size
        notional = (oz * entry_q).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
        actual_risk = (stop_distance * oz).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
        expected_profit = (
            (abs(tp_q - entry_q) * oz).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
            if tp_q is not None
            else None
        )
        est_margin = (
            (notional / leverage).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
            if (leverage is not None and leverage > 0)
            else None
        )
        margin_ok = est_margin is None or available_margin_usd is None or available_margin_usd >= est_margin
        est_comm = None
        if commission_rate is not None and commission_rate > 0:
            est_comm = (
                (notional * commission_rate).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
                if commission_type == "1"
                else (capped * commission_rate).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
            )
        return {
            "variant": label,
            "available": True,
            "reason": None,
            "qty": str(capped),
            "ounces": str(oz.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)),
            "actualRiskUsd": str(actual_risk),
            "expectedProfitUsd": str(expected_profit) if expected_profit is not None else None,
            "notionalUsd": str(notional),
            "estimatedMarginUsd": str(est_margin) if est_margin is not None else None,
            "marginSufficient": margin_ok,
            "estimatedCommissionUsd": str(est_comm) if est_comm is not None else None,
        }

    rr_ratio = (
        (abs(tp_q - entry_q) / stop_distance).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
        if tp_q is not None
        else None
    )
    return {
        "side": side,
        "entryPrice": str(entry_q),
        "stopLoss": str(sl_q),
        "takeProfit": str(tp_q) if tp_q is not None else None,
        "stopDistanceUsd": str(stop_distance),
        "rrRatio": str(rr_ratio) if rr_ratio is not None else None,
        "presetRiskUsd": str(risk_amount_usd.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)),
        "leverage": str(leverage) if leverage is not None else None,
        "conservative": build_variant(floor_qty if floor_qty >= min_qty else None, "conservative"),
        "aggressive": build_variant(ceil_qty, "aggressive"),
    }


def calculate_gold_order_preview(
    *,
    side: str,
    entry_price: Decimal,
    stop_loss: Decimal | None,
    take_profit: Decimal | None,
    risk_amount_usd: Decimal | None,
    manual_qty: Decimal | None,
    contract_size: Decimal = Decimal("100"),
    min_qty: Decimal = Decimal("0.01"),
    max_qty: Decimal = Decimal("100"),
    qty_step: Decimal = Decimal("0.01"),
    price_precision: int = 2,
    leverage: Decimal | None = None,
    commission_type: str = "",
    commission_rate: Decimal | None = None,
    available_margin_usd: Decimal | None = None,
) -> dict:
    """Pure Decimal position-sizing & margin calculator tailored for XAUUSD CFD lots."""
    if side not in {"buy", "sell"}:
        raise BitgetCfdError("下单方向必须为 buy（做多）或 sell（做空）")
    if entry_price <= 0:
        raise BitgetCfdError("入场价格必须大于 0")

    entry_q = quantize_price(entry_price, price_precision)
    sl_q = quantize_price(stop_loss, price_precision) if stop_loss is not None else None
    tp_q = quantize_price(take_profit, price_precision) if take_profit is not None else None

    if sl_q is not None:
        if side == "buy" and sl_q >= entry_q:
            raise BitgetCfdError("做多止损价必须低于入场价")
        if side == "sell" and sl_q <= entry_q:
            raise BitgetCfdError("做空止损价必须高于入场价")
    if tp_q is not None:
        if side == "buy" and tp_q <= entry_q:
            raise BitgetCfdError("做多止盈价必须高于入场价")
        if side == "sell" and tp_q >= entry_q:
            raise BitgetCfdError("做空止盈价必须低于入场价")

    stop_distance = abs(entry_q - sl_q) if sl_q is not None else None
    if manual_qty is not None:
        qty = quantize_qty(manual_qty, qty_step)
        sizing_mode = "manual"
    else:
        if sl_q is None or stop_distance is None or stop_distance <= 0:
            raise BitgetCfdError("按风险金额算手数时必须填写有效止损价")
        if risk_amount_usd is None or risk_amount_usd <= 0:
            raise BitgetCfdError("单笔风险金额必须大于 0")
        risk_per_lot = stop_distance * contract_size
        if risk_per_lot <= 0:
            raise BitgetCfdError("止损距离过小，无法计算手数")
        qty = quantize_qty(risk_amount_usd / risk_per_lot, qty_step)
        sizing_mode = "risk"

    if qty < min_qty:
        raise BitgetCfdError(
            f"计算手数 {qty} 小于最小下单手数 {min_qty}（请增大风险金额或收紧止损距离）"
        )
    if qty > max_qty:
        qty = quantize_qty(max_qty, qty_step)

    oz = qty * contract_size
    notional = (oz * entry_q).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
    actual_risk = (
        (stop_distance * oz).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
        if stop_distance is not None
        else None
    )
    expected_profit = (
        (abs(tp_q - entry_q) * oz).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
        if tp_q is not None
        else None
    )
    rr_ratio = (
        (abs(tp_q - entry_q) / stop_distance).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
        if (tp_q is not None and stop_distance is not None and stop_distance > 0)
        else None
    )

    estimated_margin = None
    if leverage is not None and leverage > 0:
        estimated_margin = (notional / leverage).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)

    margin_sufficient = True
    if estimated_margin is not None and available_margin_usd is not None:
        margin_sufficient = available_margin_usd >= estimated_margin

    estimated_commission = None
    if commission_rate is not None and commission_rate > 0:
        if commission_type == "1":
            estimated_commission = (notional * commission_rate).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
        else:
            estimated_commission = (qty * commission_rate).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)

    return {
        "side": side,
        "sizingMode": sizing_mode,
        "entryPrice": str(entry_q),
        "stopLoss": str(sl_q) if sl_q is not None else None,
        "takeProfit": str(tp_q) if tp_q is not None else None,
        "qty": str(qty),
        "ounces": str(oz.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)),
        "contractSize": str(contract_size),
        "pointValueUsd": str(oz.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)),
        "notionalUsd": str(notional),
        "estimatedMarginUsd": str(estimated_margin) if estimated_margin is not None else None,
        "marginSufficient": margin_sufficient,
        "estimatedCommissionUsd": str(estimated_commission) if estimated_commission is not None else None,
        "stopDistanceUsd": str(stop_distance) if stop_distance is not None else None,
        "actualRiskUsd": str(actual_risk) if actual_risk is not None else None,
        "expectedProfitUsd": str(expected_profit) if expected_profit is not None else None,
        "rrRatio": str(rr_ratio) if rr_ratio is not None else None,
    }
