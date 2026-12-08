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
from signal_engine.constants import FIRST_TOUCH_TYPE, REVERSAL_TYPE

CACHE_KEY = "signal:monitor:targets:v1"
REVERSAL_CACHE_KEY = "signal:monitor:reversal-targets:v1"
POLL_SECONDS = 15
SNAPSHOT_TTL = 90
logger = logging.getLogger(__name__)


def read_selection(signal_type=FIRST_TOUCH_TYPE):
    if settings.MARKET_PROVIDER == "bitget":
        return "all"
    if not settings.SIGNAL_MONITOR_SOURCE_URL:
        if signal_type == REVERSAL_TYPE:
            return ()
        from signal_engine import ema
        return ema.load_config(read=live_queue.read_cache)["scope"]
    return live_queue.read_cache(REVERSAL_CACHE_KEY if signal_type == REVERSAL_TYPE else CACHE_KEY)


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
        reversal = validated_symbols(data.get("reversal_symbols", []))
        previous = live_queue.read_cache(CACHE_KEY)
        previous_reversal = live_queue.read_cache(REVERSAL_CACHE_KEY)
        cache.set(CACHE_KEY, selected, timeout=SNAPSHOT_TTL)
        cache.set(REVERSAL_CACHE_KEY, reversal, timeout=SNAPSHOT_TTL)
        if selected != previous or reversal != previous_reversal:
            live_queue.enqueue([live_queue.SCOPE_CHANGED])
            logger.info("信号监控范围已更新 first_touch=%s reversal=%s", len(selected), len(reversal))
        return True
    except (requests.RequestException, ValueError, KeyError, TypeError, RedisError) as exc:
        logger.warning("信号监控范围未同步 (%s)", type(exc).__name__)
        return False
