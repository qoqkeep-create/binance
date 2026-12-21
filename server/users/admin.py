from django.contrib import admin

from users.models import PasswordResetCode


@admin.register(PasswordResetCode)
class PasswordResetCodeAdmin(admin.ModelAdmin):
    list_display = ("code", "target_user", "used_by", "expires_at", "used_at", "created_at")
    list_filter = ("used_at",)
    search_fields = ("code", "target_user__email", "used_by__email")
    readonly_fields = ("used_by", "used_at", "created_at")
