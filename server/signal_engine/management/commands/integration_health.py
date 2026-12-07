import time

from django.core.cache import cache
from django.core.management.base import BaseCommand, CommandError


class Command(BaseCommand):
    help = "Read signal-module process heartbeats without performing trading operations"

    def add_arguments(self, parser):
        parser.add_argument("component", choices=["market", "scheduler", "api"])

    def handle(self, *args, **options):
        component = options["component"]
        if component == "api":
            self._check_api()
            return
        keys = {
            "market": ["market:collector:heartbeat", "market:collector:last_message"],
            "scheduler": ["ops:signal-scheduler:heartbeat"],
        }[component]
        now = int(time.time() * 1000)
        for key in keys:
            value = cache.get(key)
            if not value or (isinstance(value, (int, float)) and now - value > 120000):
                raise CommandError(f"{component} heartbeat unavailable")
        self.stdout.write(f"{component} healthy")

    def _check_api(self):
        from django.db import connection
        from django.db.migrations.executor import MigrationExecutor

        try:
            with connection.cursor() as cursor:
                cursor.execute("SELECT 1")
            executor = MigrationExecutor(connection)
            if executor.migration_plan(executor.loader.graph.leaf_nodes()):
                raise CommandError("api migrations pending")
        except CommandError:
            raise
        except Exception as e:
            raise CommandError(f"api database unavailable: {e}")
        self.stdout.write("api healthy")
