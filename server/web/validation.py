"""Validation for Web terminal preferences.

Only the settings used by the existing Web UI are persisted. This keeps the
API compatible with the original Flask service while using the iOS account.
"""

import json
import math
import re
import unicodedata

from rest_framework import serializers
from market_stream.core import MAX_EXCLUDED_SYMBOLS, is_market_symbol
from market_stream.equity_ranking import MAX_POOL_SIZE as EQUITY_POOL_LIMIT
from positions.profit_alerts import validate_echobell_url
from signal_engine.constants import ACTIVE_SIGNAL_TYPES, DAILY_TOUCH_TYPE, EMA55_TOUCH_TYPE, EMA_CROSS_TYPE, FIRST_TOUCH_TYPE, REVERSAL_TYPE, RULE_INTERVALS, SIGNAL_INTERVALS as _SIGNAL_INTERVALS, ST_FLIP_TYPE


class SettingsValidationError(serializers.ValidationError):
    pass


def _visible_text(value: object, *, max_length: int, message: str, min_length: int = 0) -> str:
    if (not isinstance(value, str) or len(value) < min_length or len(value) > max_length
            or any(unicodedata.category(ch).startswith("C") for ch in value)):
        raise SettingsValidationError(message)
    return value


def _validate_chart(value: object) -> dict:
    if not isinstance(value, dict) or set(value) - {"interval", "timeFrame", "chartType", "studies", "indicators"}:
        raise SettingsValidationError("图表设置字段不正确。")
    result = {}
    for key, item in value.items():
        if key == "interval":
            if not isinstance(item, str) or not re.fullmatch(r"(?:[1-9][0-9]{0,4}[SMHDWsmhdw]?|[DWMdwm])", item):
                raise SettingsValidationError("图表周期无效。")
        elif key == "timeFrame":
            if not isinstance(item, str) or not (item == "all" or re.fullmatch(r"[1-9][0-9]{0,3}[smhdwMyY]", item)):
                raise SettingsValidationError("图表时间范围无效。")
        elif key == "chartType":
            if not isinstance(item, str) or not re.fullmatch(r"[A-Za-z0-9_-]{1,32}", item):
                raise SettingsValidationError("图表类型无效。")
        elif key == "studies":
            if not isinstance(item, list) or len(item) > 24:
                raise SettingsValidationError("图表指标设置过多。")
            for study in item:
                if not isinstance(study, dict) or set(study) - {"id", "overlay", "inputs"} or "id" not in study:
                    raise SettingsValidationError("图表指标格式不正确。")
                _visible_text(study["id"], max_length=120, min_length=1, message="图表指标标识无效。")
                if "overlay" in study and type(study["overlay"]) is not bool:
                    raise SettingsValidationError("图表指标叠加设置无效。")
                if "inputs" in study:
                    inputs = study["inputs"]
                    if not isinstance(inputs, dict) or len(inputs) > 128:
                        raise SettingsValidationError("图表指标参数过多。")
                    for name, setting in inputs.items():
                        _visible_text(name, max_length=80, min_length=1, message="图表指标参数标识无效。")
                        if setting is not None and type(setting) not in (str, bool, int, float):
                            raise SettingsValidationError("图表指标参数须为简单值。")
                        if isinstance(setting, str) and (len(setting) > 256 or any(unicodedata.category(ch).startswith("C") for ch in setting)):
                            raise SettingsValidationError("图表指标参数过长。")
                        if type(setting) in (int, float) and (abs(setting) > 1e15 or not math.isfinite(setting)):
                            raise SettingsValidationError("图表指标参数数值无效。")
        elif key == "indicators":
            result[key] = _validate_indicator_settings(item)
            continue
        result[key] = item
    if len(json.dumps(result, ensure_ascii=False, separators=(",", ":"), allow_nan=False).encode("utf-8")) > 32 * 1024:
        raise SettingsValidationError("图表设置不能超过 32KB。")
    return result


_SUPERTREND_FIELDS = {"enabled", "period", "multiplier", "upColor", "downColor", "fillUpColor", "fillDownColor", "fillOpacity"}
_INDICATOR_FIELDS = {
    "ema": {"enabled", "periods", "colors"},
    "supertrend": _SUPERTREND_FIELDS,
    "supertrend3": _SUPERTREND_FIELDS,
    "boll": {"enabled", "period", "multiplier", "upColor", "midColor", "lowColor"},
    "macd": {"enabled", "fast", "slow", "signal", "difColor", "deaColor", "upColor", "downColor"},
    "stoch": {"enabled", "rsi", "stoch", "k", "d", "kColor", "dColor"},
    "kdj": {"enabled", "period", "k", "d", "kColor", "dColor", "jColor"},
}
_HEX_COLOR = re.compile(r"#[0-9a-fA-F]{6}")


def _validate_chart_note(value: object) -> dict:
    # Existing accounts and older clients store only the first line.
    if not isinstance(value, dict) or set(value) - {"additional"} != {"text", "color", "weight"}:
        raise SettingsValidationError("图表文字字段不正确。")
    additional = value.get("additional", [])
    if not isinstance(additional, list):
        raise SettingsValidationError("图表文字记录格式不正确。")
    for text in [value["text"], *additional]:
        if not isinstance(text, str) or len(text) > 256 or any(
            unicodedata.category(ch) in {"Cc", "Cs", "Zl", "Zp"} for ch in text
        ):
            raise SettingsValidationError("每条记录须为不超过 256 个字符的单行文字。")
        if additional and not text.strip():
            raise SettingsValidationError("轮播内容不能为空。")
    color = value["color"]
    if color is not None and (not isinstance(color, str) or not _HEX_COLOR.fullmatch(color)):
        raise SettingsValidationError("文字颜色须为六位十六进制色值。")
    if type(value["weight"]) is not int or value["weight"] not in (400, 500, 600, 700):
        raise SettingsValidationError("文字粗细无效。")
    return value


def _indicator_number(value: object, *, minimum: float = 0, maximum: float = 500, integer: bool = False) -> object:
    if type(value) not in (int, float) or not math.isfinite(value) or value < minimum or value > maximum or (integer and not isinstance(value, int)):
        raise SettingsValidationError("指标参数数值无效。")
    return value


def _indicator_color(value: object) -> str:
    if not isinstance(value, str) or not _HEX_COLOR.fullmatch(value):
        raise SettingsValidationError("指标颜色值无效。")
    return value


def _validate_indicator_settings(value: object) -> dict:
    if not isinstance(value, dict) or set(value) - set(_INDICATOR_FIELDS):
        raise SettingsValidationError("指标设置格式不正确。")
    result = {}
    for group, raw in value.items():
        if not isinstance(raw, dict) or set(raw) - _INDICATOR_FIELDS[group]:
            raise SettingsValidationError("指标设置字段不正确。")
        checked = {}
        for field, item in raw.items():
            if field == "enabled":
                if type(item) is not bool:
                    raise SettingsValidationError("指标启用状态无效。")
            elif field in {"colors", "periods"}:
                if not isinstance(item, list) or len(item) != 3:
                    raise SettingsValidationError("指标数组参数无效。")
                if field == "colors":
                    checked[field] = [_indicator_color(color) for color in item]
                    continue
                checked[field] = [_indicator_number(period, minimum=1, maximum=500, integer=True) for period in item]
                continue
            elif field in {"upColor", "downColor", "fillUpColor", "fillDownColor", "midColor", "lowColor", "difColor", "deaColor", "kColor", "dColor", "jColor"}:
                item = _indicator_color(item)
            elif field == "fillOpacity":
                item = _indicator_number(item, minimum=0, maximum=1)
            elif field == "multiplier":
                item = _indicator_number(item, minimum=0.000001, maximum=50)
            elif field in {"period", "fast", "slow", "signal", "rsi", "stoch", "k", "d"}:
                item = _indicator_number(item, minimum=1, maximum=500, integer=True)
            checked[field] = item
        result[group] = checked
    return result


_DEFAULT_SYMBOL_GROUP_ID = "default"
_DEFAULT_SYMBOL_GROUP_NAME = "默认分组"
_BUILTIN_SIGNAL_TARGET_GROUPS = {_DEFAULT_SYMBOL_GROUP_ID, "watchlist", "top20", "gainers", "losers"}
_CUSTOM_GROUP_ID = re.compile(r"custom:[A-Za-z0-9_-]{1,36}")
_MAX_SYMBOL_GROUPS = 20
_MAX_GROUP_SYMBOLS = 200
_MAX_SELECTED_TARGET_GROUPS = 24


def _is_valid_usdt_contract(symbol: object) -> bool:
    return is_market_symbol(symbol) and len(str(symbol)) > 4 and str(symbol).endswith("USDT")


def _validate_signal_symbol_groups(value: object) -> list[dict]:
    if not isinstance(value, list) or len(value) > _MAX_SYMBOL_GROUPS:
        raise SettingsValidationError("币种分组数量不能超过 20 个。")
    result = []
    seen_ids: set[str] = set()
    for group in value:
        if not isinstance(group, dict) or set(group) != {"id", "name", "symbols"}:
            raise SettingsValidationError("币种分组格式不正确。")
        group_id = group["id"]
        if not isinstance(group_id, str) or (
            group_id != _DEFAULT_SYMBOL_GROUP_ID and not _CUSTOM_GROUP_ID.fullmatch(group_id)
        ):
            raise SettingsValidationError("币种分组标识无效。")
        if group_id in seen_ids:
            raise SettingsValidationError("币种分组标识不能重复。")
        seen_ids.add(group_id)
        raw_name = group["name"]
        if not isinstance(raw_name, str):
            raise SettingsValidationError("币种分组名称须为 1～24 个可见字符。")
        name = _visible_text(
            raw_name.strip(),
            min_length=1,
            max_length=24,
            message="币种分组名称须为 1～24 个可见字符。",
        )
        if group_id == _DEFAULT_SYMBOL_GROUP_ID:
            name = _DEFAULT_SYMBOL_GROUP_NAME
        symbols = group["symbols"]
        if (
            not isinstance(symbols, list)
            or len(symbols) > _MAX_GROUP_SYMBOLS
            or any(not _is_valid_usdt_contract(symbol) for symbol in symbols)
        ):
            raise SettingsValidationError("分组内币种须为最多 200 个 USDT 永续合约。")
        result.append({
            "id": group_id,
            "name": name,
            "symbols": list(dict.fromkeys(symbols)),
        })
    return result


def current_signal_configs(configs):
    """Inherit the previous rule's account groups only until the new rule has a selection."""
    if FIRST_TOUCH_TYPE not in configs:
        return configs
    current = dict(configs)
    previous = current.pop(FIRST_TOUCH_TYPE)
    current.setdefault(EMA_CROSS_TYPE, previous)
    return current


def _validate_signal_notifications(value: object) -> dict:
    allowed = {
        "app", "web",
        "echobellMessageEnabled", "echobellMessageUrl",
        "echobellCallEnabled", "echobellCallUrl",
    }
    if not isinstance(value, dict) or set(value) - allowed:
        raise SettingsValidationError("通知方式配置字段不正确。")
    checked = {}
    for key in ("app", "web", "echobellMessageEnabled", "echobellCallEnabled"):
        if key in value:
            if type(value[key]) is not bool:
                raise SettingsValidationError("通知开关须为布尔值。")
            checked[key] = value[key]
    for key in ("echobellMessageUrl", "echobellCallUrl"):
        if key in value:
            raw = value[key]
            if not isinstance(raw, str) or len(raw) > 256:
                raise SettingsValidationError("EchoBell Webhook 地址格式不正确。")
            cleaned = raw.strip()
            if cleaned:
                try:
                    cleaned = validate_echobell_url(cleaned)
                except ValueError as exc:
                    raise SettingsValidationError("EchoBell 地址须为 https://hook.echobell.one/t/... 格式。") from exc
            checked[key] = cleaned
    return checked


def _validate_signal_configs(value: object, *, allowed_custom_groups: set[str] | None = None) -> dict:
    allowed_types = {
        "ema-pullback", "st-ema-wick-pullback", "st-macd-reversal",
        EMA_CROSS_TYPE, EMA55_TOUCH_TYPE, DAILY_TOUCH_TYPE, ST_FLIP_TYPE,
        *ACTIVE_SIGNAL_TYPES, FIRST_TOUCH_TYPE, REVERSAL_TYPE,
    }
    if not isinstance(value, dict) or set(value) - allowed_types:
        raise SettingsValidationError("信号配置类型无效。")
    result = {}
    for signal_type, config in current_signal_configs(value).items():
        if not isinstance(config, dict) or set(config) - {"intervals", "targetGroup", "targetGroups", "notifications"}:
            raise SettingsValidationError("信号配置字段不正确。")
        checked = {}
        if "intervals" in config:
            allowed = RULE_INTERVALS.get(signal_type, ("3m", "5m") if signal_type == ST_FLIP_TYPE else _SIGNAL_INTERVALS)
            intervals = config["intervals"]
            if (not isinstance(intervals, list) or not 1 <= len(intervals) <= len(allowed)
                    or any(not isinstance(interval, str) or interval not in allowed for interval in intervals)):
                raise SettingsValidationError("请至少选择一个有效周期（" + "、".join(allowed) + "）。")
            checked["intervals"] = [interval for interval in allowed if interval in intervals]
        if "targetGroup" in config:
            target_group = config["targetGroup"]
            legacy_valid = isinstance(target_group, str) and target_group in {"watchlist", "top20", "gainers", "losers"}
            if not legacy_valid and "targetGroups" not in config:
                raise SettingsValidationError("信号目标币种范围无效。")
            if legacy_valid:
                checked["targetGroup"] = target_group
        if "targetGroups" in config:
            target_groups = config["targetGroups"]
            if (
                not isinstance(target_groups, list)
                or len(target_groups) > _MAX_SELECTED_TARGET_GROUPS
                or any(
                    not isinstance(group, str)
                    or (
                        group not in _BUILTIN_SIGNAL_TARGET_GROUPS
                        and not (
                            _CUSTOM_GROUP_ID.fullmatch(group)
                            and (allowed_custom_groups is None or group in allowed_custom_groups)
                        )
                    )
                    for group in target_groups
                )
            ):
                raise SettingsValidationError("信号目标币种范围无效或超出数量上限。")
            checked["targetGroups"] = list(dict.fromkeys(target_groups))
        if "notifications" in config:
            checked["notifications"] = _validate_signal_notifications(config["notifications"])
        if signal_type in ACTIVE_SIGNAL_TYPES:
            checked["intervals"] = list(RULE_INTERVALS[signal_type])
        result[signal_type] = checked
    return result


def _migrate_stored_signal_configs(value: object) -> dict:
    if not isinstance(value, dict):
        return {}
    cleaned = {}
    for signal_type, config in value.items():
        if signal_type == REVERSAL_TYPE or not isinstance(config, dict):
            continue
        item = dict(config)
        if isinstance(item.get("intervals"), list):
            allowed = RULE_INTERVALS.get(signal_type, _SIGNAL_INTERVALS)
            kept = [interval for interval in allowed if interval in item["intervals"]]
            item["intervals"] = kept or [allowed[0]]
        cleaned[signal_type] = item
    return cleaned


def _validate_signal_watchlist(value: object) -> list[str]:
    if not isinstance(value, list) or any(not isinstance(entry, str) or not entry.strip() or len(entry) > 160 for entry in value):
        raise SettingsValidationError("观察列表须为信号标识字符串数组。")
    return list(dict.fromkeys(entry.strip() for entry in value))[:300]


def _validate_excluded_symbols(value: object) -> list[str]:
    if not isinstance(value, list) or len(value) > MAX_EXCLUDED_SYMBOLS or any(
        not is_market_symbol(symbol) or len(symbol) <= 4 or not symbol.endswith("USDT") for symbol in value
    ):
        raise SettingsValidationError("排除币种须为最多 100 个 USDT 永续合约。")
    return list(dict.fromkeys(value))


def validate_patch(value: object) -> dict:
    if not isinstance(value, dict):
        raise SettingsValidationError("设置须为 JSON 对象。")
    enums = {
        "theme": {"dark", "light"},
        "activeNav": {"行情", "美股", "信号", "历史", "账户", "记事"},
        "marketGroup": {"top20", "watchlist", "alts", "gainers", "losers", "nearHigh", "nearLow"},
        "assistantTopInterval": {"2m", "5m", "10m"},
    }
    allowed = set(enums) | {"selectedSymbol", "equitySymbol", "equityChart", "equityWatchlist", "equitySignalWatchlist", "marketQuery", "showInsightPanel", "skipCloseConfirmation", "chart", "chartNote", "signalConfigs", "signalSymbolGroups", "signalWatchlist", "excludedSymbols"}
    if set(value) - allowed:
        raise SettingsValidationError("包含不支持的个人设置。")
    result = {}
    for key, item in value.items():
        # Old saved settings and in-flight updates may reference the retired placeholder.
        if key == "activeNav" and item == "引擎":
            item = "行情"
        if key in enums and (not isinstance(item, str) or item not in enums[key]):
            raise SettingsValidationError("个人设置选项无效。")
        if key in {"selectedSymbol", "equitySymbol"} and (not is_market_symbol(item) or not item.endswith("USDT") or len(item) <= 4):
            raise SettingsValidationError("合约标识无效。")
        if key == "marketQuery":
            _visible_text(item, max_length=80, message="搜索条件须不超过 80 个可见字符。")
        if key == "showInsightPanel" and type(item) is not bool:
            raise SettingsValidationError("面板设置须为布尔值。")
        if key == "skipCloseConfirmation" and type(item) is not bool:
            raise SettingsValidationError("无需确认设置须为布尔值。")
        if key in {"chart", "equityChart"}:
            item = _validate_chart(item)
        elif key == "chartNote":
            item = _validate_chart_note(item)
        elif key == "signalConfigs":
            item = _validate_signal_configs(item)
        elif key == "signalSymbolGroups":
            item = _validate_signal_symbol_groups(item)
        elif key == "equityWatchlist":
            if not isinstance(item, list) or len(item) > EQUITY_POOL_LIMIT or any(not _is_valid_usdt_contract(s) for s in item):
                raise SettingsValidationError(f"美股自选须为最多 {EQUITY_POOL_LIMIT} 个 USDT 合约。")
            item = list(dict.fromkeys(item))
        elif key in {"signalWatchlist", "equitySignalWatchlist"}:
            item = _validate_signal_watchlist(item)
        elif key == "excludedSymbols":
            item = _validate_excluded_symbols(item)
        result[key] = item
    return result


def merge_settings(existing: object, patch: object) -> dict:
    allowed = {"theme", "activeNav", "marketGroup", "selectedSymbol", "equitySymbol", "equityChart", "equityWatchlist", "equitySignalWatchlist", "marketQuery", "showInsightPanel", "skipCloseConfirmation", "assistantTopInterval", "chart", "chartNote", "signalConfigs", "signalSymbolGroups", "signalWatchlist", "excludedSymbols"}
    current = {key: value for key, value in existing.items() if key in allowed} if isinstance(existing, dict) else {}
    checked = validate_patch(patch)
    merged = {**current, **checked}
    for key in ("chart", "equityChart"):
        if isinstance(current.get(key), dict) and isinstance(checked.get(key), dict):
            merged[key] = {**current[key], **checked[key]}
    custom_group_ids: set[str] = set()
    if "signalSymbolGroups" in merged:
        validated_groups = _validate_signal_symbol_groups(merged["signalSymbolGroups"])
        merged["signalSymbolGroups"] = validated_groups
        custom_group_ids = {group["id"] for group in validated_groups if group["id"] != _DEFAULT_SYMBOL_GROUP_ID}
    if "signalConfigs" in merged:
        stored_configs = _migrate_stored_signal_configs(current.get("signalConfigs", {}))
        for fields in stored_configs.values():
            if isinstance(fields.get("targetGroups"), list):
                fields["targetGroups"] = [
                    group for group in fields["targetGroups"]
                    if group in _BUILTIN_SIGNAL_TARGET_GROUPS or group in custom_group_ids
                ]
        configs = _validate_signal_configs(stored_configs, allowed_custom_groups=custom_group_ids)
        for signal_type, fields in checked.get("signalConfigs", {}).items():
            if "targetGroups" in fields:
                _validate_signal_configs({signal_type: fields}, allowed_custom_groups=custom_group_ids)
            previous = configs.get(signal_type, {})
            merged_rule = {**previous, **fields}
            if isinstance(previous.get("notifications"), dict) and isinstance(fields.get("notifications"), dict):
                merged_rule["notifications"] = {**previous["notifications"], **fields["notifications"]}
            configs[signal_type] = merged_rule
            if "targetGroups" in fields:
                configs[signal_type].pop("targetGroup", None)
        merged["signalConfigs"] = {
            signal_type: {
                "intervals": ["15m"],
                "targetGroups": [] if "targetGroup" in fields else [_DEFAULT_SYMBOL_GROUP_ID],
                **fields,
            }
            for signal_type, fields in configs.items()
        }
    return validate_patch(merged)
