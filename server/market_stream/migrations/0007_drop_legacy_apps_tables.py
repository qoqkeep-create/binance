# 2026-11-29 精简收尾：删除前端无引用且无路由的 3 个 app 的数据表。
# invite_code/trading_plan 为 0 行；trading_experience 有 8 行，删除前已导出备份。
# 各表仅外键引用 users，无相互引用，DROP 顺序无关。
from django.db import migrations

LEGACY_TABLES = (
    "invite_code",
    "trading_experience",
    "trading_plan",
)


class Migration(migrations.Migration):

    dependencies = [
        ("market_stream", "0006_drop_signal_research_tables"),
    ]

    operations = [
        migrations.RunSQL(
            sql=[f"DROP TABLE IF EXISTS {table};" for table in LEGACY_TABLES],
            reverse_sql=migrations.RunSQL.noop,
        ),
    ]
