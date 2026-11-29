from rest_framework.response import Response
from rest_framework.views import exception_handler

try:
    from api_bindings.exceptions import ApiBindingConflictError
except ImportError:  # 信号模块部署不包含 api_bindings 应用
    ApiBindingConflictError = None


def custom_exception_handler(exc, context):
    if ApiBindingConflictError is not None and isinstance(exc, ApiBindingConflictError):
        return Response(
            {"code": 409, "message": str(exc), "data": None},
            status=409,
        )
    response = exception_handler(exc, context)
    if response is None:
        return response

    message = "请求参数错误"
    if isinstance(response.data, dict):
        detail = response.data.get("detail")
        if detail:
            message = str(detail)
        else:
            first_key = next(iter(response.data.keys()), None)
            if first_key:
                first_val = response.data[first_key]
                if isinstance(first_val, list) and first_val:
                    message = str(first_val[0])
                else:
                    message = str(first_val)

    response.data = {"code": response.status_code, "message": message, "data": None}
    return response
