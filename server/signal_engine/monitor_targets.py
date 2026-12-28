"""Read the Seoul account selection without importing the account apps in Japan."""

import logging
from urllib.parse import urlsplit

import requests
from django.conf import settings
from django.core.cache import cache
from redis.exceptions import RedisError

from market_stream.catalog import BUSINESS_UNIVERSE_LIMIT
from market_stream.core import symbol_name
from signal_engine import live_queue
from signal_engine.constants import ALIGN_MOMENTUM_TYPE, DAILY_TOUCH_TYPE, EMA_CROSS_TYPE, EMA55_TOUCH_TYPE, REVERSAL_TYPE, ST_FLIP_DUAL_TYPE, ST_FLIP_TYPE

CACHE_KEY = "signal:monitor:targets:v1"
ALIGN_CACHE_KEY = "signal:monitor:align-momentum-targets:v1"
TOUCH_CACHE_KEY = "signal:monitor:ema55-touch-targets:v1"
DAILY_CACHE_KEY = "signal:monitor:daily-touch-targets:v1"
FLIP_CACHE_KEY = "signal:monitor:st-flip-targets:v1"
FLIP_DUAL_CACHE_KEY = "signal:monitor:st-flip-dual-targets:v1"
POLL_SECONDS = 15
SNAPSHOT_TTL = 90
logger = logging.getLogger(__name__)


def read_selection(signal_type=EMA_CROSS_TYPE):
    if settings.MARKET_PROVIDER == "bitget":
        return "all"
    if not settings.SIGNAL_MONITOR_SOURCE_URL:
        if signal_type == REVERSAL_TYPE:
            return ()
        from signal_engine import ema
        return ema.load_config(read=live_queue.read_cache)["scope"]
    keys = {
        ALIGN_MOMENTUM_TYPE: ALIGN_CACHE_KEY,
        EMA55_TOUCH_TYPE: TOUCH_CACHE_KEY,
        DAILY_TOUCH_TYPE: DAILY_CACHE_KEY,
        ST_FLIP_TYPE: FLIP_CACHE_KEY,
        ST_FLIP_DUAL_TYPE: FLIP_DUAL_CACHE_KEY,
    }
    return live_queue.read_cache(keys.get(signal_type, CACHE_KEY))


def validated_symbols(symbols):
    if (not isinstance(symbols, list) or len(symbols) > BUSINESS_UNIVERSE_LIMIT
            or any(not isinstance(symbol, str) or symbol_name(symbol, settings.MARKET_QUOTE_ASSET) != symbol
                   for symbol in symbols)):
        raise ValueError("invalid monitor targets")
    return tuple(sorted(set(symbols)))


def sync_targets():
    url = settings.SIGNAL_MONITOR_SOURCE_URL
    key = settings.SIGNAL_MONITOR_KEY
    if urlsplit(url).scheme != "https" or not key:
        logger.error("信号监控范围来源需要 HTTPS 地址和服务密钥")
        return False
    try:
        response = requests.get(url, headers={"Accept": "application/json", "X-Signal-Monitor-Key": key},
                                timeout=(2, 4), allow_redirects=False)
        if response.status_code != 200:
            raise ValueError("monitor source unavailable")
        data = response.json()["data"]
        selected = validated_symbols(data["symbols"])
        align = validated_symbols(data.get("align_symbols", data["symbols"]))
        touch = validated_symbols(data.get("ema55_symbols", data["symbols"]))
        daily = validated_symbols(data.get("daily_symbols", data["symbols"]))
        flip = validated_symbols(data.get("flip_symbols", data["symbols"]))
        flip_dual = validated_symbols(data.get("flip_dual_symbols", data["symbols"]))
        previous_align = live_queue.read_cache(ALIGN_CACHE_KEY)
        previous_flip = live_queue.read_cache(FLIP_CACHE_KEY)
        previous_flip_dual = live_queue.read_cache(FLIP_DUAL_CACHE_KEY)
        previous_daily = live_queue.read_cache(DAILY_CACHE_KEY)
        previous = live_queue.read_cache(CACHE_KEY)
        previous_touch = live_queue.read_cache(TOUCH_CACHE_KEY)
        cache.set(CACHE_KEY, selected, timeout=SNAPSHOT_TTL)
        cache.set(ALIGN_CACHE_KEY, align, timeout=SNAPSHOT_TTL)
        cache.set(TOUCH_CACHE_KEY, touch, timeout=SNAPSHOT_TTL)
        cache.set(DAILY_CACHE_KEY, daily, timeout=SNAPSHOT_TTL)
        cache.set(FLIP_CACHE_KEY, flip, timeout=SNAPSHOT_TTL)
        cache.set(FLIP_DUAL_CACHE_KEY, flip_dual, timeout=SNAPSHOT_TTL)
        if (align != previous_align or selected != previous or touch != previous_touch
                or daily != previous_daily or flip != previous_flip or flip_dual != previous_flip_dual):
            live_queue.enqueue([live_queue.SCOPE_CHANGED])
            logger.info("信号监控范围已更新 align=%s flip_dual=%s ema_cross=%s ema55=%s daily=%s flip=%s",
                        len(align), len(flip_dual), len(selected), len(touch), len(daily), len(flip))
        return True
    except (requests.RequestException, ValueError, KeyError, TypeError, RedisError) as exc:
        logger.warning("信号监控范围未同步 (%s)", type(exc).__name__)
        return False
