from django.db import migrations


def restore_trading_experience_table(apps, schema_editor):
    TradingExperience = apps.get_model("experiences", "TradingExperience")
    table = TradingExperience._meta.db_table
    if table not in schema_editor.connection.introspection.table_names():
        schema_editor.create_model(TradingExperience)


class Migration(migrations.Migration):
    atomic = False

    dependencies = [
        ("experiences", "0001_initial"),
        ("market_stream", "0007_drop_legacy_apps_tables"),
    ]

    operations = [
        migrations.RunPython(restore_trading_experience_table, migrations.RunPython.noop),
    ]
