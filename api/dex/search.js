export default async function handler(req,res) {
  res.setHeader('Cache-Control','s-maxage=15, stale-while-revalidate=30');
  if(req.method!=='GET'){res.setHeader('Allow','GET');return res.status(405).json({error:'Method not allowed.'});}
  const q=typeof req.query?.q==='string'?req.query.q.trim():'';
  if(!q||q.length>100)return res.status(400).json({error:'Enter a search term up to 100 characters.'});
  try {
    const upstream=await fetch('https://api.dexscreener.com/latest/dex/search?q='+encodeURIComponent(q),{headers:{Accept:'application/json'},signal:AbortSignal.timeout(12000)});
    if(!upstream.ok)return res.status(502).json({error:'The market-data provider is temporarily unavailable.'});
    const data=await upstream.json();
    const pairs=Array.isArray(data.pairs)?data.pairs.slice(0,60).map(p=>({
      chainId:p.chainId,dexId:p.dexId,url:p.url,pairAddress:p.pairAddress,
      baseToken:{name:p.baseToken?.name,symbol:p.baseToken?.symbol,address:p.baseToken?.address},
      quoteToken:{name:p.quoteToken?.name,symbol:p.quoteToken?.symbol,address:p.quoteToken?.address},
      priceUsd:p.priceUsd,volume:p.volume?{h24:p.volume.h24}:null,
      liquidity:p.liquidity?{usd:p.liquidity.usd}:null,
      priceChange:p.priceChange?{h24:p.priceChange.h24}:null
    })).filter(p=>typeof p.url==='string'&&p.url.startsWith('https://')):[];
    return res.status(200).json({pairs});
  } catch {return res.status(502).json({error:'Could not reach the public market-data provider.'});}
}