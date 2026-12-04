"""Lossless binary64 values for detector checkpoints and signal payloads in MySQL JSON."""

import json


# Keep the ordinary numeric fields usable by existing MySQL JSON queries. The sparse
# sidecar stores exact bits only for floats, along their original object/array paths.
_FLOATS = "_signal_binary64_v1"


def _float_values(value):
    if isinstance(value, float):
        return value.hex()
    if isinstance(value, dict):
        items = value.items()
    elif isinstance(value, (list, tuple)):
        items = enumerate(value)
    else:
        return None
    result = {}
    for key, item in items:
        exact = _float_values(item)
        if exact is not None:
            result[str(key)] = exact
    return result or None


def _restore(value, exact):
    if isinstance(exact, str):
        return float.fromhex(exact)
    for key, item in exact.items():
        position = int(key) if isinstance(value, list) else key
        value[position] = _restore(value[position], item)
    return value


class SignalJSONEncoder(json.JSONEncoder):
    def encode(self, value):
        if isinstance(value, dict) and (exact := _float_values(value)):
            value = {**value, _FLOATS: exact}
        return super().encode(value)


class SignalJSONDecoder(json.JSONDecoder):
    def decode(self, text):
        value = super().decode(text)
        if isinstance(value, dict) and _FLOATS in value:
            _restore(value, value.pop(_FLOATS))
        return value
