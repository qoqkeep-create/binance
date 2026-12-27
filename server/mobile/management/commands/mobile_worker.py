import asyncio
import logging
import time
from concurrent.futures import ThreadPoolExecutor

from django.core.management.base import BaseCommand
from django.core.cache import cache
from django.conf import settings
from django.db import close_old_connections, transaction
from django.utils import timezone

from market_stream import bus
from mobile.account_stream import run as streams
from mobile.commands import execute_account
from mobile.models import AccountInbox, AccountOutbox, TradingCommand
from mobile.worker_wake import wait_for_work

log = logging.getLogger(__name__)
HEARTBEAT_INTERVAL_SECONDS = 5.0
IDLE_POLL_SECONDS = 2.5


def bindings_to_process():
    close_old_connections()
    pending = TradingCommand.objects.filter(status__in=["PENDING", "RUNNING", "UNKNOWN"]).values_list("binding_id_snapshot", flat=True).distinct()
    inbox = AccountInbox.objects.filter(processed=False).values_list("binding_id_snapshot", flat=True).distinct()
    return set(pending) | set(inbox)


def publish_outbox() -> int:
    close_old_connections()
    with transaction.atomic():
        rows = list(AccountOutbox.objects.select_for_update().filter(published_at__isnull=True).order_by("id")[:100])
        if rows:
            bus.publish_private_batch([
                (row.channel, row.event_key, row.payload, row.user_id, row.trading_mode) for row in rows
            ])
            AccountOutbox.objects.filter(pk__in=[row.pk for row in rows]).update(published_at=timezone.now())
        return len(rows)


async def run():
    pool = ThreadPoolExecutor(max_workers=4, thread_name_prefix="account-worker")
    stream_task = asyncio.create_task(streams())
    running = {}
    last_heartbeat = 0.0
    try:
        while True:
            if stream_task.done() and settings.ACCOUNT_STREAM_ENABLED:
                await stream_task
                raise RuntimeError("Account stream supervisor stopped")
            completed_any = False
            for key in list(running):
                if running[key].done():
                    completed_any = True
                    try:
                        running[key].result()
                    except Exception as exc:
                        log.warning("Account worker deferred binding=%s (%s)", key, type(exc).__name__)
                    del running[key]
            try:
                pending_bindings = await asyncio.to_thread(bindings_to_process)
            except Exception as exc:
                log.warning("Account worker scan deferred (%s)", type(exc).__name__)
                pending_bindings = ()
            for binding_id in pending_bindings:
                if binding_id not in running:
                    running[binding_id] = asyncio.get_running_loop().run_in_executor(pool, execute_account, binding_id)
            published_count = 0
            try:
                published_count = await asyncio.to_thread(publish_outbox)
                now_mono = time.monotonic()
                if now_mono - last_heartbeat >= HEARTBEAT_INTERVAL_SECONDS:
                    await asyncio.to_thread(cache.set, "mobile:worker:heartbeat", int(time.time()*1000), 60)
                    last_heartbeat = now_mono
            except Exception as exc:
                log.warning("Private event delivery deferred (%s)", type(exc).__name__)
            if pending_bindings or published_count or completed_any or running:
                await asyncio.sleep(0.1)
            else:
                await asyncio.to_thread(wait_for_work, IDLE_POLL_SECONDS)
    finally:
        stream_task.cancel()
        await asyncio.gather(stream_task, return_exceptions=True)
        pool.shutdown(wait=True)


class Command(BaseCommand):
    help = "Run durable account commands, user streams and private event outbox"

    def handle(self, *args, **options):
        asyncio.run(run())
