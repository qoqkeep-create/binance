# 2026-11-29 退役收尾：删除信号研究功能的 4 张空表。
# 表均为 0 行；researchaimodelselection 有外键引用 ai_model，
# 必须先删引用方再删被引用方。历史建表迁移保留在 git，可据此恢复。
from django.db import migrations

RESEARCH_TABLES = (
    "signal_research_researchaimodelselection",
    "signal_research_ai_model",
    "signal_research_sample",
    "signal_research_strategy",
)


class Migration(migrations.Migration):

    dependencies = [
        ("market_stream", "0005_watchlist_and_market_cap"),
    ]

    operations = [
        migrations.RunSQL(
            sql=[f"DROP TABLE IF EXISTS {table};" for table in RESEARCH_TABLES],
            reverse_sql=migrations.RunSQL.noop,
        ),
    ]
