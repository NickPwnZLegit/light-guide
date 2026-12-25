// LightVault public read-only asset catalog v1. Copy unchanged to the ecosystem wallet.
// No identity, session, signing, transfer, staking, pricing or private data functionality.
export const catalogVersion='1.0.0';
export const networks=Object.freeze({
  1:Object.freeze({name:'Ethereum',rpc:'https://ethereum-rpc.publicnode.com',explorer:'https://etherscan.io'}),
  25:Object.freeze({name:'Cronos',rpc:'https://evm.cronos.org',explorer:'https://cronoscan.com'}),
  9200:Object.freeze({name:'Lightchain Mainnet',rpc:'https://rpc.mainnet.lightchain.ai',explorer:'https://mainnet.lightscan.app'}),
  8200:Object.freeze({name:'Lightchain Testnet',rpc:'https://rpc.testnet.lightchain.ai',explorer:'https://testnet.lightscan.app'})
});
export const lcai='0x9cA8530CA349c966Fe9ef903Df17a75B8A778927';
export const loh='0xd95f1912224e3642f7665ed18063d23e6c4413da';
const usdc='0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48';
export const assets=Object.freeze([
  {key:'mainnet',symbol:'LCAI',chain:9200,about:'Native Lightchain currency for gas and network services.',action:'Bridge LCAI',url:'https://bridge.lightchain.ai/'},
  {key:'ethereum',symbol:'LCAI',chain:1,contract:lcai,about:'LCAI on Ethereum is separate from native Lightchain LCAI.',action:'View on Uniswap',url:'https://app.uniswap.org/explore/tokens/ethereum/'+lcai},
  {key:'eth',symbol:'ETH',chain:1,about:'Native Ethereum network currency.'},
  {key:'usdc',symbol:'USDC',chain:1,contract:usdc,about:'USDC on Ethereum Mainnet.',action:'View contract',url:networks[1].explorer+'/token/'+usdc},
  {key:'cro',symbol:'CRO',chain:25,about:'Native Cronos network currency.'},
  {key:'cronos',symbol:'LOH',chain:25,contract:loh,about:'Light of Hope community memecoin on Cronos. A token purchase is not a donation.',action:'View Cronos Launch',url:'https://launch.cronos.com/token/'+loh},
  {key:'testnet',symbol:'LCAI',chain:8200,testnet:true,about:'Test-only LCAI, no monetary value. Separate from Mainnet.'},
  {key:'hope',symbol:'HOPE',chain:9200,planned:true,about:'Planned humanitarian utility token. No verified Lightchain contract.'},
  {key:'eden',symbol:'EDEN',chain:9200,planned:true,about:'Planned identity and governance token. No verified Lightchain contract.'},
  {key:'pwnz',symbol:'PWNZ',chain:9200,planned:true,about:'Planned gaming and creator token. No verified Lightchain contract.'}
].map(Object.freeze));
export const validAddress=value=>typeof value==='string'&&/^0x[0-9a-f]{40}$/i.test(value);
export function formatQuantity(n,decimals){
  if(!Number.isInteger(decimals)||decimals<0||decimals>255||typeof n!=='bigint'||n<0n)throw Error('Invalid quantity');
  if(!decimals)return String(n);
  const s=n.toString().padStart(decimals+1,'0');
  return s.slice(0,-decimals)+'.'+(s.slice(-decimals).replace(/0+$/,'')||'0');
}
// Never round balances through floating point. Small nonzero values remain distinguishable from zero.
export function displayBalance(value){
  if(typeof value!=='string'||!/^\d+(?:\.\d+)?$/.test(value))return 'Unavailable';
  const [whole,frac='']=value.split('.');
  const short=frac.slice(0,6).replace(/0+$/,'');
  if(whole==='0'&&/[1-9]/.test(frac)&&!short)return '<0.000001';
  return whole.replace(/\B(?=(\d{3})+(?!\d))/g,',')+(short?'.'+short:'');
}
async function readChain(chain,address,selected,request){
  const rpc=async(method,params=[])=>{
    const response=await request(networks[chain].rpc,{method:'POST',headers:{'Content-Type':'application/json'},redirect:'error',
      body:JSON.stringify({jsonrpc:'2.0',id:1,method,params}),signal:AbortSignal.timeout(5000)});
    const data=await response.json();
    if(!response.ok||data.error||typeof data.result!=='string'||!/^0x[0-9a-f]{1,64}$/i.test(data.result))throw Error('Invalid RPC result');
    return BigInt(data.result);
  };
  if(await rpc('eth_chainId')!==BigInt(chain))throw Error('Wrong chain');
  return Promise.all(selected.map(async asset=>{
    try{
      if(!asset.contract)return [asset.key,formatQuantity(await rpc('eth_getBalance',[address,'latest']),18)];
      const call=data=>rpc('eth_call',[{to:asset.contract,data},'latest']);
      const [decimals,amount]=await Promise.all([call('0x313ce567'),call('0x70a08231'+address.slice(2).padStart(64,'0'))]);
      return [asset.key,formatQuantity(amount,Number(decimals))];
    }catch{return [asset.key,null]}
  }));
}
export async function readBalances(address,{keys,request=fetch}={}){
  if(!validAddress(address))throw Error('Invalid wallet address');
  const selected=assets.filter(a=>!a.planned&&(!keys||keys.includes(a.key)));
  const chains=[...new Set(selected.map(a=>a.chain))];
  const groups=await Promise.all(chains.map(chain=>{
    const group=selected.filter(a=>a.chain===chain);
    return readChain(chain,address,group,request).catch(()=>group.map(a=>[a.key,null]));
  }));
  return Object.fromEntries(groups.flat());
}
// Both apps expose local, independently deployed public-balance readers.
// They accept a public address only, never a session token, proof, cookie, or override RPC URL.
export async function balanceHandler(req,res,keys){
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  if(req.method!=='POST')return res.status(405).end();
  if(req.headers?.['sec-fetch-site']==='cross-site')return res.status(403).json({error:'Use the wallet on this site.'});
  if(!validAddress(req.body?.address))return res.status(400).json({error:'Invalid wallet address.'});
  return res.status(200).json(await readBalances(req.body.address,{keys}));
}
