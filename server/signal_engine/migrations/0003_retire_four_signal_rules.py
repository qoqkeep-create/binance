from django.db import migrations
from django.db.models import Q


def delete_retired_rules(apps, schema_editor):
    retired = Q(signal_type__in=("ema-pullback", "st-ema-wick-pullback", "st-macd-reversal")) | Q(
        signal_type="st-ema144-touch", rule_version__in=("1", "2", "3")
    )
    for name in ("PatternSignal", "PatternScanState"):
        model = apps.get_model("signal_engine", name)
        model.objects.using(schema_editor.connection.alias).filter(retired).delete()


class Migration(migrations.Migration):
    dependencies = [("signal_engine", "0002_pattern_signal_state")]
    operations = [migrations.RunPython(delete_retired_rules)]
