from django.db import migrations, models


def restore_trading_plan_table(apps, schema_editor):
    TradingPlan = apps.get_model("plans", "TradingPlan")
    table = TradingPlan._meta.db_table
    if table not in schema_editor.connection.introspection.table_names():
        schema_editor.create_model(TradingPlan)


class Migration(migrations.Migration):
    atomic = False

    dependencies = [
        ("plans", "0001_initial"),
        ("market_stream", "0007_drop_legacy_apps_tables"),
    ]

    operations = [
        migrations.RunPython(restore_trading_plan_table, migrations.RunPython.noop),
        migrations.AlterField(
            model_name="tradingplan",
            name="timeframe",
            field=models.CharField(
                choices=[
                    ("3m", "3m"),
                    ("5m", "5m"),
                    ("15m", "15m"),
                    ("1h", "1h"),
                    ("4h", "4h"),
                    ("1d", "1d"),
                ],
                default="1h",
                max_length=4,
            ),
        ),
    ]
