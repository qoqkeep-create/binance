from datetime import timedelta

from django.db import migrations
from django.utils import timezone


def prune_expired_signals(apps, schema_editor):
    signal = apps.get_model("market_analysis", "MarketAnalysisSignal")
    cutoff = timezone.now() - timedelta(hours=4)
    signal.objects.using(schema_editor.connection.alias).filter(candle_close_time__lt=cutoff).delete()


class Migration(migrations.Migration):
    dependencies = [("market_analysis", "0001_initial")]
    operations = [migrations.RunPython(prune_expired_signals)]
