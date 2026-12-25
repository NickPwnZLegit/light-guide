import {formatUnits,getAddress} from 'ethers';

import {lcai,loh} from '../../src/data/assets.js';

export async function tokenBalance(wallet,chain,asset) {
  const [url,contract]=({25:['https://evm.cronos.org',loh],1:['https://ethereum-rpc.publicnode.com',lcai],9200:['https://rpc.mainnet.lightchain.ai'],8200:['https://rpc.testnet.lightchain.ai']})[chain]||[];
  if(!url)throw Error('Unsupported chain');
  async function rpc(method,params=[]) {
    const response=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({jsonrpc:'2.0',id:1,method,params}),signal:AbortSignal.timeout(5000)});
    const {result,error}=await response.json();
    if (!response.ok || error || !/^0x[0-9a-f]+$/i.test(result)) throw Error('RPC unavailable');
    return BigInt(result);
  }
  if (await rpc('eth_chainId')!==BigInt(chain)) throw Error('Unexpected network');
  if (['eth','native','cro'].includes(asset)) return formatUnits(await rpc('eth_getBalance',[wallet,'latest']),18);
  const to=asset==='usdc'?'0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48':contract;
  const call=data=>rpc('eth_call',[{to,data},'latest']);
  const [decimals,amount]=await Promise.all([call('0x313ce567'),call('0x70a08231'+getAddress(wallet).slice(2).padStart(64,'0'))]);
  if(decimals>255n)throw Error('Invalid token decimals');
  return formatUnits(amount,Number(decimals));
}

export default async function handler(req,res) {
  res.setHeader('Cache-Control','no-store');
  if (req.method!=='POST') return res.status(405).end();
  let wallet;
  try { wallet=getAddress(req.body?.address); }
  catch { return res.status(400).json({error:'Invalid wallet address.'}); }
  if (req.body?.includeVault===true) {
    const [eth,usdc,cro,testnet]=await Promise.all([tokenBalance(wallet,1,'eth'),tokenBalance(wallet,1,'usdc'),tokenBalance(wallet,25,'cro'),tokenBalance(wallet,8200,'native')].map(task=>task.catch(()=>null)));
    return res.status(200).json({eth,usdc,cro,testnet});
  }
  const [mainnet,ethereum,cronos]=await Promise.all([
    tokenBalance(wallet,9200,'native'),tokenBalance(wallet,1),tokenBalance(wallet,25)
  ].map(task=>task.catch(()=>null)));
  return res.status(200).json({mainnet,ethereum,cronos});
}

