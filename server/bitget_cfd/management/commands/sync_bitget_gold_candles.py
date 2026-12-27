import json

from django.core.management.base import BaseCommand

from bitget_cfd.candles import backfill_symbol_history


class Command(BaseCommand):
    help = "Pre-populate persistent MySQL K-line cache for Bitget TradFi Gold (XAUUSD)."

    def add_arguments(self, parser):
        parser.add_argument("--symbol", default="XAUUSD", help="XAUUSD, XAUUSD.s, or XAUUSD.pro")
        parser.add_argument("--side", default="buy", choices=("buy", "sell"))

    def handle(self, *args, **options):
        summary = backfill_symbol_history(symbol=options["symbol"], side=options["side"])
        self.stdout.write(json.dumps({"symbol": options["symbol"], "side": options["side"], "cached": summary}))
