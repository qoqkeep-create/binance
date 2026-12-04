from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("signal_engine", "0003_retire_four_signal_rules")]
    operations = [
        migrations.AddConstraint(
            model_name="patternsignal",
            constraint=models.UniqueConstraint(
                fields=["symbol", "interval", "signal_type", "rule_version", "flip_open_time", "trigger_open_time"],
                name="pattern_signal_flip_bar",
            ),
        ),
        migrations.RemoveConstraint(model_name="patternsignal", name="pattern_signal_flip_identity"),
    ]
