from django.utils import timezone

from market_stream.catalog import coin_symbol
from market_stream.models import MarketCapitalization, MarketSymbol


def publish_fixture_universe(*symbols):
    for symbol in symbols:
        MarketSymbol.objects.get_or_create(symbol=symbol, defaults={"quote_asset": "USDT"})
    MarketCapitalization.objects.update_or_create(pk="coingecko", defaults={
        "coins": {coin_symbol(symbol): {"market_cap": str(1000 - index)} for index, symbol in enumerate(symbols)},
        "universe": list(symbols),
        "refreshed_at": timezone.now(),
    })
