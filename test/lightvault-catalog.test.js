import test from 'node:test';
import assert from 'node:assert/strict';
import {assets,readBalances,displayBalance,balanceHandler} from '../lib/lightvault.mjs';
const address='0x'+'a'.repeat(40);
test('one fixed catalog reads seven distinct assets in four chains, no writes',async()=>{
 const calls=[];
 const result=await readBalances(address,{request:async(url,options)=>{
   const chain=url.includes('cronos')?25:url.includes('testnet')?8200:url.includes('mainnet.lightchain')?9200:1;
   const call=JSON.parse(options.body);
   calls.push({...call,chain});
   const value=call.method==='eth_chainId'?chain:call.method==='eth_call'&&call.params[0].data==='0x313ce567'?18:1;
   return Response.json({result:'0x'+value.toString(16)});
 }});
 assert.equal(Object.keys(result).length,7);
 assert.equal(result.mainnet,'0.000000000000000001');
 assert.equal(result.testnet,result.mainnet);
 assert.equal(calls.filter(c=>c.method==='eth_chainId').length,4);
 assert.ok(calls.every(c=>['eth_chainId','eth_call','eth_getBalance'].includes(c.method)));
 assert.ok(assets.filter(a=>a.planned).every(a=>!a.contract&&!(a.key in result)));
 assert.equal(displayBalance('10000000000000000000000000001.123456789'),'10,000,000,000,000,000,000,000,000,001.123456');
 assert.equal(displayBalance(result.mainnet),'<0.000001');
});
test('wrong network fails independently, zero differs from unavailable',async()=>{
 const result=await readBalances(address,{request:async(url,options)=>{
   const method=JSON.parse(options.body).method;
   const chain=url.includes('cronos')?1:url.includes('testnet')?8200:url.includes('mainnet.lightchain')?9200:1;
   return Response.json({result:'0x'+(method==='eth_chainId'?chain:0).toString(16)});
 }});
 assert.equal(result.cro,null);assert.equal(result.cronos,null);
 assert.equal(result.mainnet,'0.0');assert.equal(displayBalance(null),'Unavailable');assert.equal(displayBalance('0.0'),'0');
});
test('balance handler rejects cross-site requests, invalid accounts and non-POST without RPC',async()=>{
 for(const [req,status] of [[{method:'POST',headers:{'sec-fetch-site':'cross-site'},body:{address}},403],[{method:'POST',body:{address:'x'}},400],[{method:'GET'},405]]){
   const res={setHeader(){},status(code){this.code=code;return this},json(){},end(){}};
   await balanceHandler(req,res);assert.equal(res.code,status);
 }
});
