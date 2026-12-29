import test from 'node:test';
import assert from 'node:assert/strict';
import {Wallet} from 'ethers';
import {login,authorize,usage,balance} from '../lib/guide.js';
import chat from '../api/lightchain/chat.js';
import models from '../api/lightchain/models.js';

function store() {
  const files=new Map();
  return {
    async list({prefix}){
      return {blobs:[...files.keys()].filter(k=>k.startsWith(prefix)).map(pathname=>({pathname})),hasMore:false};
    },
    async get(key) {
      const row=files.get(key);
      return row && {stream:row.value,blob:{etag:row.etag}};
    },
    async put(key,value,opt) {
      assert.equal(opt.access,'private');
      const row=files.get(key);
      if (row && (!opt.ifMatch || row.etag!==opt.ifMatch)) throw Error('conflict');
      files.set(key,{value,etag:String(Number(row?.etag||0)+1)});
    }
  };
}
const headers={host:'guide.example',origin:'https://guide.example'};
const response=()=>({setHeader(){},status(s){this.code=s;return this},json(data){this.data=data}});
test('both public entry points deny direct calls',async()=>{
  for (const handler of [chat,models]) {
    const res=response();
    await handler({headers,method:handler===chat?'POST':'GET'},res);
    assert.equal(res.code,403);
  }
});
test('signatures, nonce replay, revocation, multiple wallets and domain isolation',async()=>{
  const a=Wallet.createRandom(),b=Wallet.createRandom(),unknown=Wallet.createRandom();
  process.env.GUIDE_AI_WALLETS=JSON.stringify({admin:[a.address,b.address]});
  process.env.GUIDE_AI_ORIGIN=headers.origin;
  process.env.BLOB_READ_WRITE_TOKEN='local-mock-only';
  const db=store();
  assert.equal(await login({headers,body:{address:unknown.address}},db),null);
  const ids=[];
  for (const wallet of [a,b]) {
    const {challenge,message}=await login({headers,body:{address:wallet.address}},db);
    const body={challenge,signature:await unknown.signMessage(message)};
    assert.equal(await login({headers,body},db),null);
    body.signature=await wallet.signMessage(message);
    const {token}=await login({headers,body},db);
    await assert.rejects(login({headers,body},db),/conflict/);
    const req={headers:{...headers,authorization:'Bearer '+token}};
    ids.push(authorize(req,response()).id);
    assert.equal(authorize({headers:{...req.headers,host:'other.example'}},response()),null);
    req.headers.authorization+='x';
    assert.equal(authorize(req,response()),null);
    req.headers.authorization='Bearer '+token;
    const saved=process.env.GUIDE_AI_WALLETS;
    delete process.env.GUIDE_AI_WALLETS;
    assert.equal(authorize(req,response()),null);
    process.env.GUIDE_AI_WALLETS=saved;
  }
  assert.equal(ids[0],ids[1]);
});
test('parallel reservations admit five per person per UTC date and rank topics',async()=>{
  const db=store(), day=new Date('2026-12-21T23:59:59Z');
  const results=await Promise.all(Array.from({length:12},()=>usage('person','DEX Scanner',db,day)));
  assert.equal(results.filter(r=>r.accepted).length,5);
  assert.equal((await usage('person',null,db,day)).remaining,0);
  assert.equal((await usage('other',null,db,day)).remaining,5);
  assert.deepEqual((await usage('other',null,db,day)).topics,[['DEX Scanner',5]]);
  assert.equal((await usage('person',null,db,new Date(+day+1000))).remaining,5);
});
test('balance checks chain, retains precision, rejects testnet',async t=>{
  let chain=9200;
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    const {method}=JSON.parse(options.body);
    return Response.json({result:method==='eth_chainId'?'0x'+chain.toString(16):'0xde0b6b3a7640001'});
  });
  assert.equal(await balance('wallet'),'1.000000000000000001');
  chain=8200;
  await assert.rejects(balance('wallet'),/Wrong network/);
});

import balances from '../api/lightchain/balances.js';
import {lcai} from '../src/data/assets.js';
test('public wallet reads only fixed assets with token-specific precision and independent errors',async t=>{
  const wallet=Wallet.createRandom().address;
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    const {method,params}=JSON.parse(options.body);
    assert.ok(!url.includes('cronos'));
    if (url.includes('lightchain')) throw Error('Offline');
    if (method==='eth_chainId') return Response.json({result:'0x1'});
    assert.equal(method,'eth_call');
    assert.equal(params[0].to,lcai);
    if (params[0].data==='0x313ce567') return Response.json({result:'0x3'});
    assert.equal(params[0].data,'0x70a08231'+wallet.slice(2).padStart(64,'0'));
    return Response.json({result:'0x7b'});
  });
  const res=response();
  await balances({method:'POST',body:{address:wallet}},res);
  assert.deepEqual(res.data,{mainnet:null,ethereum:'0.123'});
  await balances({method:'POST',body:{address:'invalid'}},res);
  assert.equal(res.code,400);
});
test('LightVault balances keep native ETH and USDC precision separate',async t=>{
  const account=Wallet.createRandom().address;
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    const {method,params}=JSON.parse(options.body);
    const chain=url.includes('testnet')?8200:1;
    if(method==='eth_chainId')return Response.json({result:'0x'+chain.toString(16)});
    if(method==='eth_getBalance')return Response.json({result:'0xde0b6b3a7640000'});
    assert.equal(params[0].to.toLowerCase(),'0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48');
    return Response.json({result:params[0].data==='0x313ce567'?'0x6':'0xf4240'});
  });
  const res=response();
  await balances({method:'POST',body:{address:account,includeVault:true}},res);
  assert.deepEqual(res.data,{eth:'1.0',usdc:'1.0',testnet:'1.0'});
});


import {questionWallet,configuredOrigin,badgeWallet} from '../lib/guide.js';
import questionHandler,{handleQuestions} from '../api/questions.js';
test('free questions require a verified wallet session without granting admin or badge access',async()=>{
  const wallet=Wallet.createRandom();
  process.env.GUIDE_AI_ORIGIN=headers.origin;
  process.env.GUIDE_AI_WALLETS='{}';
  process.env.BLOB_READ_WRITE_TOKEN='mock-key';
  const db=store(),{challenge,message}=await login({headers,body:{address:wallet.address}},db,'free');
  assert.match(message,/No payment/);
  const {token}=await login({headers,body:{challenge,signature:await wallet.signMessage(message)}},db,'free');
  const req={headers:{...headers,authorization:'Bearer '+token}};
  assert.equal(questionWallet(req),wallet.address);
  assert.equal(authorize(req,response()),null);
  assert.equal(badgeWallet(req),undefined);
  assert.equal(questionWallet({headers:{...req.headers,host:'wrong.example'}}),null);
  const res=response();
  await questionHandler({headers,method:'POST',body:{action:'knowledge-search',text:'mainnet'}},res);
  assert.equal(res.code,403);
  const post=async(overrides={},h=req.headers)=>{
    const out=response();
    await handleQuestions({headers:h,method:'POST',body:{action:'community-post',publish:true,project:'filament',text:'When is the next update?',requestId:'1'.repeat(36),...overrides}},out,db);
    return out;
  };
  assert.equal((await post({wallet:wallet.address},headers)).code,403);
  assert.equal((await post({project:'pwnz'})).code,403);
  assert.equal((await post({text:'word '.repeat(251)})).code,400);
  assert.equal((await post({publish:false})).code,400);
  assert.equal((await post({action:'admin-reply'})).code,403);
  const board=(await post()).data;
  assert.equal(board.enabled,false);
  assert.equal(board.communityPosting,true);
  assert.equal(board.threads.length,1);
  assert.equal('authorKey' in board.threads[0],false);
  assert.equal((await post()).data.threads.length,1);
  for(let i=2;i<=5;i++)assert.equal((await post({requestId:String(i).repeat(36)})).code,200);
  assert.equal((await post({requestId:'6'.repeat(36)})).code,429);
  const legacy=response();
  await handleQuestions({...req,method:'POST',body:{action:'knowledge-search',publish:true,text:'Old client'}},legacy,db);
  assert.equal(legacy.code,400);
  const permitted=response();
  await handleQuestions({...req,method:'POST',body:{action:'knowledge-search',publish:true,permanent:true,text:'what is the current price today?'}},permitted,db);
  assert.equal(permitted.data.published,true);
  assert.equal(permitted.code,200);
  const archive=response();
  await handleQuestions({method:'GET',query:{chat:'public',service:'directory'}},archive,db);
  assert.equal(archive.data.rows[0].question,'what is the current price today?');
  assert.equal(archive.data.rows[0].answer,permitted.data.answer);
  assert.equal(configuredOrigin({VERCEL_ENV:'production',VERCEL_URL:'random.vercel.app'}),'https://light-guide-lcai.vercel.app');
  assert.equal(configuredOrigin({VERCEL_ENV:'preview',VERCEL_URL:'random.vercel.app'}),'https://random.vercel.app');
});

test('production rebrand permits only the two known origins and binds free sessions to their issuing domain',async()=>{
  const original=process.env.GUIDE_AI_ORIGIN, env=process.env.VERCEL_ENV;
  delete process.env.GUIDE_AI_ORIGIN;process.env.VERCEL_ENV='production';
  process.env.BLOB_READ_WRITE_TOKEN='mock-key';
  try{
    const wallet=Wallet.createRandom(),db=store();
    const old={host:'light-of-hope-guide.vercel.app',origin:'https://light-of-hope-guide.vercel.app'};
    const next={host:'light-guide-lcai.vercel.app',origin:'https://light-guide-lcai.vercel.app'};
    for(const h of [old,next]){
      const {challenge,message}=await login({headers:h,body:{address:wallet.address}},db,'free');
      const {token}=await login({headers:h,body:{challenge,signature:await wallet.signMessage(message)}},db,'free');
      assert.equal(questionWallet({headers:{...h,authorization:'Bearer '+token}}),wallet.address);
      const other=h===old?next:old;
      assert.equal(questionWallet({headers:{...other,authorization:'Bearer '+token}}),null);
    }
    assert.equal(await login({headers:{host:'untrusted.example',origin:'https://untrusted.example'},body:{address:wallet.address}},db,'free'),null);
  }finally{
    if(original===undefined)delete process.env.GUIDE_AI_ORIGIN;else process.env.GUIDE_AI_ORIGIN=original;
    if(env===undefined)delete process.env.VERCEL_ENV;else process.env.VERCEL_ENV=env;
  }
});
