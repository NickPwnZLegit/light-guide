import {demoWallet} from '../src/data/reviewDemo.js'
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { getAddress, verifyMessage, formatEther } from 'ethers';
import * as blob from '@vercel/blob';

const privateRead = {access:'private', useCache:false};
const createOnly = {access:'private', addRandomSuffix:false, allowOverwrite:false};
const now = () => Date.now();
const mac = value => createHmac('sha256', process.env.BLOB_READ_WRITE_TOKEN)
  .update('guide-ai-v1:'+value).digest('hex');

function person(address) {
  const people = JSON.parse(process.env.GUIDE_AI_WALLETS || '{}');
  const matches = Object.entries(people).filter(([id,wallets]) =>
    /^[a-zA-Z0-9_-]{1,64}$/.test(id) && Array.isArray(wallets) &&
    wallets.some(wallet => getAddress(wallet) === address));
  return matches.length === 1 ? matches[0][0] : null;
}
function issue(type,address,origin,seconds) {
  const start = now();
  const data = Buffer.from(JSON.stringify({type,address,origin,start,
    end:start+seconds*1000, nonce:randomBytes(24).toString('hex')})).toString('base64url');
  return data+'.'+mac(data);
}
function read(token,type,origin) {
  if (typeof token !== 'string' || token.length>2048) return null;
  const [data,signature,...extra] = token.split('.');
  if (extra.length || !/^[a-f0-9]{64}$/.test(signature || '') ||
      !timingSafeEqual(Buffer.from(signature),Buffer.from(mac(data)))) return null;
  const p = JSON.parse(Buffer.from(data,'base64url').toString());
  return p.type===type && p.origin===origin && p.end>now() && (type.startsWith('demo-') ? process.env.VERCEL_ENV==='preview' && demoWallet(p.address) : type.startsWith('badge-') || type.startsWith('free-') || person(p.address)) ? p : null;
}
// Bind production signatures to the public Guide origin, not the generated deployment URL.
const productionOrigins=['https://light-guide-lcai.vercel.app','https://light-of-hope-guide.vercel.app'];
export function configuredOrigin(env=process.env,host) {
  if(env.GUIDE_AI_ORIGIN)return env.GUIDE_AI_ORIGIN;
  if(env.VERCEL_ENV==='production')return productionOrigins.find(o=>new URL(o).host===host)||productionOrigins[0];
  return env.VERCEL_URL && 'https://'+env.VERCEL_URL;
}
export function originFor(req) {
  const origin = configuredOrigin(process.env,req.headers.host);
  if (!origin || new URL(origin).origin!==origin || !origin.startsWith('https://') ||
      req.headers.host!==new URL(origin).host || (req.headers.origin && req.headers.origin!==origin)) return null;
  return origin;
}
function message(p) {
  return [
    new URL(p.origin).host+' wants you to sign in with your Ethereum account:',
    p.address,'',p.type==='demo-challenge'?'Open the private Light Guide demo inbox for 15 minutes. No production access, payment or publishing.':p.type==='badge-challenge'?'Enable Guide achievement tracking. No payment or admin access.':p.type==='free-challenge'?'Sign in to your Light Guide wallet profile and ask free questions. No payment, spending approval, or admin access.':'Sign in to Lightchain Intelligence. No transfer or spending approval.','',
    'URI: '+p.origin,'Version: 1','Chain ID: 9200','Nonce: '+p.nonce,
    'Issued At: '+new Date(p.start).toISOString(),'Expiration Time: '+new Date(p.end).toISOString()
  ].join('\n');
}
export async function login(req,storage=blob,badges=false) {
  const origin = originFor(req);
  if (!origin || req.headers.origin!==origin || !process.env.BLOB_READ_WRITE_TOKEN) return null;
  const free=badges==='free';
  const demo=badges==='demo'
  if(demo&&process.env.VERCEL_ENV!=='preview')return null
  const type=demo?'demo-challenge':free?'free-challenge':badges?'badge-challenge':'challenge';
  const {address,challenge,signature} = req.body || {};
  if (!challenge) {
    const wallet = getAddress(address);
    if(demo&&!demoWallet(wallet))return null;
    if (!badges && !person(wallet)) return null;
    const token = issue(type,wallet,origin,300);
    return {challenge:token,message:message(read(token,type,origin))};
  }
  const p = read(challenge,type,origin);
  if (!p || typeof signature!=='string' || signature.length>150 ||
      verifyMessage(message(p),signature)!==p.address) return null;
  await storage.put('guide-ai/nonces/'+p.nonce, String(p.end), createOnly);
  return {token:issue(demo?'demo-session':free?'free-session':badges?'badge-session':'session',p.address,origin,badges&&!demo?86400:900)};
}
export function authorize(req,res) {
  try {
    const origin = originFor(req);
    const p = origin && read(req.headers.authorization?.match(/^Bearer (\S+)$/)?.[1],'session',origin);
    if (p) return {address:p.address,id:mac('person:'+person(p.address))};
  } catch {}
  res.status(403).json({error:'Sign in again with an approved admin wallet.'});
  return null;
}
export async function balance(address) {
  async function rpc(method,params) {
    const response = await fetch('https://rpc.mainnet.lightchain.ai',{
      method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(6000),
      body:JSON.stringify({jsonrpc:'2.0',id:1,method,params})
    });
    const data = await response.json();
    if (!response.ok || data.error || !/^0x[0-9a-f]+$/i.test(data.result)) throw Error('RPC unavailable');
    return BigInt(data.result);
  }
  if (await rpc('eth_chainId',[])!==9200n) throw Error('Wrong network');
  return formatEther(await rpc('eth_getBalance',[address,'latest']));
}

// One private, versioned document per UTC day. Never persist questions or answers.
export async function usage(id,topic=null,storage=blob,date=new Date()) {
  const day = date.toISOString().slice(0,10);
  const path = 'guide-ai/days/'+day+'.json';
  for (let attempt=0;attempt<6;attempt++) {
    const file = await storage.get(path,privateRead);
    const state = file ? await new Response(file.stream).json() : {counts:{},topics:{}};
    const used = state.counts[id] ?? 0;
    if (!Number.isInteger(used) || used<0 || used>5) throw Error('Invalid quota');
    const accepted = Boolean(topic && used<5);
    if (accepted) {
      state.counts[id]=used+1;
      state.topics[topic]=(state.topics[topic] || 0)+1;
      if (file && !file.blob.etag) throw Error('Missing version');
      try {
        await storage.put(path,JSON.stringify(state),file ?
          {access:'private',addRandomSuffix:false,ifMatch:file.blob.etag} : createOnly);
      } catch (err) {
        if (attempt===5) throw err;
        continue;
      }
    }
    return {day,accepted,remaining:5-(state.counts[id]||0),
      topics:Object.entries(state.topics).sort((a,b)=>b[1]-a[1]).slice(0,3)};
  }
}

export function badgeWallet(req) {
  const origin=originFor(req);
  const token=req.headers.authorization?.match(/^Bearer (\S+)$/)?.[1];
  if(!origin)return null;
  return read(token,'badge-session',origin)?.address || read(token,'session',origin)?.address;
}



export function questionWallet(req) {
  try {
    const origin=originFor(req);
    if(!origin)return null;
    const token=req.headers.authorization?.match(/^Bearer (\S+)$/)?.[1];
    return read(token,'free-session',origin)?.address || read(token,'badge-session',origin)?.address || read(token,'session',origin)?.address || null;
  } catch {return null;}
}

export function demoSession(req){
  try{
    const origin=originFor(req)
    return origin&&read(req.headers.authorization?.match(/^Bearer (\S+)$/)?.[1],'demo-session',origin)
  }catch{return null}
}
