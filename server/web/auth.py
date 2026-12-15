"""Browser sessions use independent rotating HttpOnly cookies per account."""
import re

from django.conf import settings
from django.utils.decorators import method_decorator
from django.views.decorators.cache import never_cache
from rest_framework.exceptions import AuthenticationFailed, ValidationError
from rest_framework.parsers import JSONParser
from rest_framework.permissions import AllowAny
from rest_framework.views import APIView
from rest_framework_simplejwt.authentication import JWTAuthentication
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.serializers import TokenRefreshSerializer
from rest_framework_simplejwt.tokens import AccessToken, RefreshToken
from rest_framework_simplejwt.utils import datetime_from_epoch

from common.response import fail, ok
from mobile.auth import MobileLoginView, MobileRegisterView, user_payload
from users.models import User
from users.views import _clear_refresh_cookie, _set_refresh_cookie


def _cookie(owner):
    # Send one credential to its own endpoints, even with many saved accounts.
    prefix = settings.AUTH_REFRESH_COOKIE_PATH.rstrip("/")
    return {
        "name": f"{settings.AUTH_REFRESH_COOKIE_NAME}_web_{owner}",
        "path": f"{prefix}/api/web/auth/{owner}/",
    }


def _ios_access(raw):
    access = AccessToken(raw)
    access.set_exp(from_time=datetime_from_epoch(access["iat"]), lifetime=settings.IOS_ACCESS_TOKEN_LIFETIME)
    return str(access)


class _ScopedLogin:
    authentication_classes = ()
    parser_classes = (JSONParser,)

    @method_decorator(never_cache)
    def post(self, request):
        # Preserve the existing login limits, registration policy and agreement.
        response = super().post(request)
        if response.data.get("code") == 200:
            owner = response.data["data"]["user"]["id"]
            cookie = response.cookies.pop(settings.AUTH_REFRESH_COOKIE_NAME)
            raw = cookie.value
            if request.headers.get("X-Platform") == "ios":
                # Bind the lifetime policy at password login. A header on a
                # later refresh must not upgrade a web or unmarked cookie.
                refresh = RefreshToken(raw)
                refresh["session_client"] = "ios"
                raw = str(refresh)
                data = response.data["data"]
                data["accessToken"] = _ios_access(data["accessToken"])
            _set_refresh_cookie(response, raw, **_cookie(owner))
        return response


class WebLoginView(_ScopedLogin, MobileLoginView):
    pass


class WebRegisterView(_ScopedLogin, MobileRegisterView):
    pass


def _verified_token(raw, owner):
    # The client supplies only a selector. Identity comes from the signed token.
    if raw:
        try:
            token = RefreshToken(raw)
            if str(token.get("user_id")) == owner:
                return token
        except TokenError:
            pass
    return None


@method_decorator(never_cache, name="dispatch")
class _WebSessionView(APIView):
    permission_classes = (AllowAny,)
    authentication_classes = ()
    parser_classes = (JSONParser,)

    def initial(self, request, *args, **kwargs):
        super().initial(request, *args, **kwargs)
        if not re.fullmatch(r"[1-9][0-9]{0,18}", kwargs["owner"]) or not isinstance(request.data, dict):
            raise ValidationError("登录账号格式错误")


class WebRefreshView(_WebSessionView):
    def post(self, request, owner):
        raw = request.COOKIES.get(_cookie(owner)["name"])
        migrate = not raw and request.data.get("migrate") is True
        if migrate:
            raw = request.COOKIES.get(settings.AUTH_REFRESH_COOKIE_NAME)
        expired = fail("登录状态已过期，请重新登录。", code=401, status=401)
        token = _verified_token(raw, owner)
        if token is None:
            return expired
        serializer = TokenRefreshSerializer(data={"refresh": raw})
        try:
            user = JWTAuthentication().get_user(token)
            if not serializer.is_valid():
                return expired
        except (AuthenticationFailed, User.DoesNotExist, TokenError):
            # A different tab may have rotated it already. Do not clear its cookie.
            return expired
        data = serializer.validated_data
        if token.get("session_client") == "ios" and request.headers.get("X-Platform") == "ios":
            data["access"] = _ios_access(data["access"])
        response = ok(data={"accessToken": data["access"], "user": user_payload(user)})
        if migrate:
            _clear_refresh_cookie(response)
        return _set_refresh_cookie(response, data.get("refresh", raw), **_cookie(owner))


class WebLogoutView(_WebSessionView):
    def post(self, request, owner):
        token = _verified_token(request.COOKIES.get(_cookie(owner)["name"]), owner)
        if token is not None:
            token.blacklist()
        return _clear_refresh_cookie(ok(message="已移除本机登录状态"), **_cookie(owner))
