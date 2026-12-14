"""Loopback-only Django authentication for testIsolatedAccountSwitchAndRelaunch."""
import json
import os
from pathlib import Path
import secrets
import sys
from wsgiref.simple_server import WSGIRequestHandler, make_server


def deny_outbound(event, _args):
    if event in {"socket.connect", "socket.sendto"}:
        raise RuntimeError("The login fixture cannot contact external services")


class QuietHandler(WSGIRequestHandler):
    def log_message(self, *_args):
        pass


def main():
    password = os.environ.get("INTEGRATION_LOCAL_SWITCH_PASSWORD")
    if not password:
        raise SystemExit("Set a disposable INTEGRATION_LOCAL_SWITCH_PASSWORD for both the fixture and UI test")
    sys.addaudithook(deny_outbound)
    sys.path.insert(0, str(Path(__file__).resolve().parents[4] / "server"))
    os.environ.clear()
    os.environ.update(
        DJANGO_SETTINGS_MODULE="riskon.settings", PYTHON_DOTENV_DISABLED="1",
        DB_ENGINE="sqlite", USE_REDIS_CACHE="False", RUN_SCHEDULER_IN_WEB="false",
        AUTH_REFRESH_COOKIE_SECURE="false", SECRET_KEY=secrets.token_hex(40),
        SHARED_SIGNAL_ENGINE="true",
    )
    import django
    from django.conf import settings
    from django.core.management import call_command
    from django.core.wsgi import get_wsgi_application

    settings.DATABASES = {"default": {"ENGINE": "django.db.backends.sqlite3", "NAME": ":memory:"}}
    settings.PASSWORD_HASHERS = ["django.contrib.auth.hashers.MD5PasswordHasher"]
    django.setup()
    from rest_framework.exceptions import AuthenticationFailed
    from rest_framework_simplejwt.authentication import JWTAuthentication
    from users.models import User

    call_command("migrate", interactive=False, verbosity=0)
    balances = {}
    for name, balance in [("alpha", "1250.00"), ("beta", "2350.00")]:
        user = User.objects.create_user(name + "@example.invalid", password)
        balances[user.pk] = balance

    authenticate = get_wsgi_application()
    jwt = JWTAuthentication()

    def serve(env, start):
        path = env["PATH_INFO"]
        if path.startswith("/api/web/auth/") or path in {"/api/auth/me", "/api/auth/logout"}:
            return authenticate(env, start)
        if env["REQUEST_METHOD"] != "GET" and path not in {
            "/api/push/devices/register", "/api/push/devices/unregister"
        }:
            start("404 Not Found", [])
            return []
        data = {
            "/v1/api/info": None, "/v1/account/profile": {"display_name": "Test"},
            "/v1/auth/admin-settings": {"open_registration": True},
            "/api/market/tickers": {"tickers": []}, "/api/market/symbols": {"symbols": []},
            "/api/market/klines": {"items": []},
        }.get(path, [] if path.endswith("list") else {})
        if path == "/v1/account/info":
            token = env.get("HTTP_AUTHORIZATION", "").removeprefix("Bearer ")
            try:
                owner = jwt.get_user(jwt.get_validated_token(token))
            except AuthenticationFailed:
                start("401 Unauthorized", [])
                return []
            data = {"balance": balances[owner.pk]}
        start("200 OK", [("Content-Type", "application/json")])
        return [json.dumps({"code": 200, "data": data}).encode()]

    with make_server("127.0.0.1", 8787, serve, handler_class=QuietHandler) as server:
        print("Isolated login fixture ready on 127.0.0.1:8787", flush=True)
        server.serve_forever()


if __name__ == "__main__":
    main()
