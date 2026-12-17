const ETHEREUM_TOKEN = '0x9cA8530CA349c966Fe9ef903Df17a75B8A778927';
const DEXSCREENER = 'https://api.dexscreener.com/token-pairs/v1/ethereum/' + ETHEREUM_TOKEN;
const LBANK_PAIRS = 'https://api.lbank.info/v2/currencyPairs.do';
const LBANK_TICKER = 'https://api.lbank.info/v2/ticker/24hr.do?symbol=lcai_usdt';

async function getJson(url) {
  const response = await fetch(url, { headers: { accept: 'application/json' } });
  if (!response.ok) throw new Error('HTTP ' + response.status);
  return response.json();
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 's-maxage=30, stale-while-revalidate=60');
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

  const [ethereumResult, lbankResult] = await Promise.allSettled([
    getJson(DEXSCREENER),
    (async () => {
      const [pairs, ticker] = await Promise.all([getJson(LBANK_PAIRS), getJson(LBANK_TICKER)]);
      const listed = pairs?.result === 'true' && Array.isArray(pairs.data) &&
        pairs.data.some(pair => String(pair).toLowerCase() === 'lcai_usdt');
      const row = Array.isArray(ticker?.data) ? ticker.data.find(item =>
        String(item.symbol).toLowerCase() === 'lcai_usdt') : null;
      if (!listed || !row || ticker?.result !== 'true') throw new Error('LCAI/USDT is not confirmed by the public LBank market endpoints.');
      return {
        exchange: 'LBank',
        market: 'LCAI/USDT',
        last: row.ticker?.latest ?? null,
        high24h: row.ticker?.high ?? null,
        low24h: row.ticker?.low ?? null,
        change24hPercent: row.ticker?.change ?? null,
        volume24h: row.ticker?.vol ?? null,
        turnover24h: row.ticker?.turnover ?? null,
        timestamp: row.timestamp ?? ticker.ts ?? null,
        url: 'https://www.lbank.com/en-US/trade/lcai_usdt',
      };
    })(),
  ]);

  let ethereum;
  if (ethereumResult.status === 'fulfilled' && Array.isArray(ethereumResult.value)) {
    ethereum = ethereumResult.value.filter(pair =>
      String(pair.chainId).toLowerCase() === 'ethereum' &&
      [pair.baseToken?.address, pair.quoteToken?.address].some(address =>
        String(address).toLowerCase() === ETHEREUM_TOKEN.toLowerCase()) &&
      /uniswap/i.test(String(pair.dexId || ''))
    ).map(pair => ({
      dex: pair.dexId,
      pairAddress: pair.pairAddress,
      pairUrl: pair.url,
      baseToken: pair.baseToken,
      quoteToken: pair.quoteToken,
      priceUsd: pair.priceUsd ?? null,
      priceNative: pair.priceNative ?? null,
      liquidityUsd: pair.liquidity?.usd ?? null,
      volume24hUsd: pair.volume?.h24 ?? null,
      change24hPercent: pair.priceChange?.h24 ?? null,
      transactions24h: pair.txns?.h24 ?? null,
      pairCreatedAt: pair.pairCreatedAt ?? null,
    })).slice(0, 20);
  } else {
    ethereum = null;
  }

  const lbank = lbankResult.status === 'fulfilled' ? lbankResult.value : null;
  return res.status(200).json({
    ethereum: {
      chain: 'Ethereum',
      tokenAddress: ETHEREUM_TOKEN,
      dex: 'Uniswap',
      pools: ethereum,
      status: ethereum === null ? 'unavailable' : ethereum.length ? 'live' : 'no-pools',
      message: ethereum === null ? 'Ethereum pool data is temporarily unavailable.' :
        ethereum.length ? 'Verified against the official LCAI Ethereum token address.' :
        'No Uniswap pools were returned for the verified LCAI contract.',
    },
    lbank: {
      marketType: 'centralized-exchange',
      market: lbank,
      status: lbank ? 'live' : 'unavailable',
      message: lbank ? 'Public LBank pair list and ticker confirmed LCAI/USDT.' :
        'LBank public market data is temporarily unavailable or the pair could not be confirmed.',
    },
    sources: {
      ethereum: 'DexScreener token-pairs API, filtered to Ethereum + official LCAI contract + Uniswap.',
      lbank: 'LBank public currency-pairs and 24-hour ticker endpoints.',
    },
    fetchedAt: new Date().toISOString(),
  });
}
