from django.conf import settings
from rest_framework import serializers


class ApiBindSerializer(serializers.Serializer):
    api_key = serializers.CharField(max_length=512)
    secret_key = serializers.CharField(max_length=512)
    passphrase = serializers.CharField(required=False, allow_blank=True, default="", max_length=512)
    alias = serializers.CharField(max_length=20)

    default_error_messages = {
        "alias_blank": "API备注不能为空",
    }

    exchange_account = serializers.ChoiceField(choices=("classic", "uta", "binance"), required=False)

    def validate(self, attrs):
        if settings.MARKET_PROVIDER == "bitget":
            if attrs.get("exchange_account") not in {"classic", "uta"} or not attrs.get("passphrase"):
                raise serializers.ValidationError("请选择 Bitget 账户类型并输入 API Passphrase")
        elif attrs.get("exchange_account", "binance") != "binance":
            raise serializers.ValidationError("该站点只接受 Binance 账户")
        else:
            attrs["exchange_account"] = "binance"
        return attrs

    def validate_alias(self, value):
        value = (value or "").strip()
        if not value:
            self.fail("alias_blank")
        return value
