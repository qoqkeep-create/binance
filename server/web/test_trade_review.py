import base64
import json
from unittest.mock import patch

import requests
from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase, override_settings
from rest_framework.test import APIClient

from web.trade_review import ENDPOINT, MAX_BYTES, MODEL, ReviewThrottle, normalize_trade

IMAGE = base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=")
TRADE = {
    "symbol": "TEST/USDT", "side": "long",
    "openTime": "2026-12-08 04:53", "closeTime": "2026-12-08 13:50:01",
    "openPrice": "123.01234567", "closePrice": "130.08900123",
    "leverage": "15", "pnl": "+42", "roi": "+7", "quantity": "18",
}


@override_settings(CACHES={"default": {"BACKEND": "django.core.cache.backends.locmem.LocMemCache",
                                      "LOCATION": "trade-review-tests"}})
@patch.dict("os.environ", DASHSCOPE_API_KEY="test-credential")
@patch("web.trade_review.requests.post")
class TradeReviewTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = get_user_model().objects.create_user(email="review@example.com", password="TestPassword8!")
        self.client.force_authenticate(self.user)
        throttle = ReviewThrottle()
        throttle.cache.delete(throttle.cache_format % {"scope": throttle.scope, "ident": self.user.pk})

    def submit(self, image=IMAGE, mime="image/png"):
        file = SimpleUploadedFile("image.png", image, content_type=mime)
        return self.client.post("/api/web/trade-review", {"image": file}, format="multipart")

    def test_login_required(self, post):
        self.client.force_authenticate(None)
        self.assertEqual(self.submit().status_code, 401)
        post.assert_not_called()

    def test_invalid_upload_and_missing_key_never_sent(self, post):
        self.assertEqual(self.submit(b"invalid").status_code, 400)
        self.assertEqual(self.submit(b"x" * (MAX_BYTES + 1)).status_code, 413)
        self.assertEqual(self.submit(IMAGE, "image/jpeg").status_code, 400)
        self.assertEqual(self.client.post("/api/web/trade-review", {"image": "https://example.org/image"},
                                          format="multipart").status_code, 400)
        with patch.dict("os.environ", DASHSCOPE_API_KEY=""):
            self.assertEqual(self.submit().status_code, 503)
        post.assert_not_called()

    def test_transcription_order_precision_and_time_zone(self, post):
        other = {**TRADE, "symbol": "ethusdt", "side": "short", "openPrice": "2,014.12", "pnl": None}
        rows = [TRADE, other, {"symbol": "TESTUSDT"}, {**TRADE, "closeTime": None}]
        post.return_value.json.return_value = {"choices": [{
            "finish_reason": "stop", "message": {"content": json.dumps({"trades": rows})},
        }]}
        response = self.submit()
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response["Cache-Control"], "no-store")
        self.assertEqual(response.data["data"]["skipped"], 2)
        first, second = response.data["data"]["trades"]
        self.assertEqual(first, {**TRADE, "symbol": "TESTUSDT", "openTime": 1796676780, "closeTime": 1796709001})
        self.assertEqual((second["symbol"], second["openPrice"], second["pnl"], second["side"]),
                         ("ETHUSDT", "2014.12", None, "short"))
        self.assertEqual(post.call_args.args, (ENDPOINT,))
        params = post.call_args.kwargs
        self.assertFalse(params["allow_redirects"])
        self.assertEqual(params["headers"]["Authorization"], "Bearer test-credential")
        self.assertEqual(params["json"]["model"], MODEL)
        data_url = params["json"]["messages"][1]["content"][0]["image_url"]["url"]
        self.assertEqual(data_url, "data:image/png;base64," + base64.b64encode(IMAGE).decode())
        self.assertNotIn(data_url, str(response.data))

    def test_file_above_json_body_limit(self, post):
        post.return_value.json.return_value = {"choices": [{
            "finish_reason": "stop", "message": {"content": json.dumps({"trades": [TRADE]})},
        }]}
        self.assertEqual(self.submit(IMAGE + b"x" * 300_000).status_code, 200)
        post.assert_called_once()

    def test_reject_ambiguous_trades(self, post):
        for patch_row in [{"side": "buy"}, {"openPrice": "1,41.3"}, {"openPrice": "NaN"},
                          {"openPrice": "0"}, {"closePrice": "-1"}, {"symbol": "USDT"},
                          {"symbol": "BTCUSDC"}, {"openTime": "2026-02-29 10:01"},
                          {"closeTime": "2026-12-08 04:52"}]:
            self.assertIsNone(normalize_trade({**TRADE, **patch_row}))
        post.return_value.json.return_value = {"choices": [{
            "finish_reason": "stop", "message": {"content": '{"trades":[]}'},
        }]}
        self.assertEqual(self.submit().status_code, 400)

    def test_errors_and_truncation_are_sanitized(self, post):
        for error, status in [(requests.Timeout("private"), 504), (requests.HTTPError("private"), 502)]:
            post.side_effect = error
            response = self.submit()
            self.assertEqual(response.status_code, status)
            self.assertNotIn("private", str(response.data))
        post.side_effect = None
        for reason, text in [("length", '{"trades":[]}'), ("stop", "bad"), ("stop", '{"trades":{}}')]:
            post.return_value.json.return_value = {"choices": [{"finish_reason": reason, "message": {"content": text}}]}
            self.assertEqual(self.submit().status_code, 502)

    def test_account_rate_limit(self, post):
        post.side_effect = requests.Timeout()
        for _ in range(6):
            self.assertEqual(self.submit().status_code, 504)
        self.assertEqual(self.submit().status_code, 429)
        self.assertEqual(post.call_count, 6)
