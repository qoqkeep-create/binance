from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("market_stream", "0009_repair_queue_indexes")]

    operations = [
        migrations.AddField(
            model_name="marketcapitalization", name="universe",
            field=models.JSONField(default=list),
        ),
    ]
