from django.core.management.base import BaseCommand, CommandError
from django.utils import timezone

from common.utils import normalize_email
from users.models import PasswordResetCode, User


class Command(BaseCommand):
    help = "签发一枚一次性密码重置确认码（8 位字母数字，默认 1 小时有效）。"

    def add_arguments(self, parser):
        parser.add_argument(
            "--email",
            dest="email",
            default="",
            help="可选：限定仅对指定邮箱账号生效；留空则交给任意需要改密的账号使用一次即作废。",
        )
        parser.add_argument(
            "--minutes",
            dest="minutes",
            type=int,
            default=60,
            help="有效时长（分钟），默认 60 分钟（1 小时）。",
        )

    def handle(self, *args, **options):
        email = normalize_email(options.get("email") or "")
        minutes = options.get("minutes") or 60
        if minutes < 1 or minutes > 24 * 60:
            raise CommandError("--minutes 必须在 1 到 1440 之间")

        target_user = None
        if email:
            target_user = User.objects.filter(email=email, is_active=True).first()
            if not target_user:
                raise CommandError(f"未找到有效账号：{email}")

        record = PasswordResetCode.issue(
            target_user=target_user,
            ttl_seconds=minutes * 60,
        )
        local_exp = timezone.localtime(record.expires_at).strftime("%Y-%m-%d %H:%M:%S %Z")
        scope = target_user.email if target_user else "任意账号（一次性）"
        self.stdout.write(self.style.SUCCESS(f"确认码: {record.code}"))
        self.stdout.write(f"适用范围: {scope}")
        self.stdout.write(f"有效期至: {local_exp}（{minutes} 分钟，使用一次后自动作废）")
