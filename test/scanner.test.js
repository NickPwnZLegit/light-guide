import test from 'node:test';
import assert from 'node:assert/strict';
import scanner from '../api/lightchain-pools.js';
test('scanner rejects non-Lightchain networks and returns genuine empty factory without fabricated pools',async()=>{
  const original=globalThis.fetch;
  let chain='0x2008', methods=[];
  globalThis.fetch=async(_url,{body})=>{
    const {method}=JSON.parse(body);methods.push(method);
    const result={eth_chainId:chain,eth_getCode:'0x6000',eth_call:'0x'+'0'.repeat(64),eth_blockNumber:'0x10'}[method];
    return {ok:true,json:async()=>({result})};
  };
  const response=()=>({setHeader(){},status(n){this.code=n;return this},json(body){this.body=body}});
  try{
    let res=response();await scanner({method:'GET'},res);
    assert.equal(res.code,502);assert.deepEqual(methods,['eth_chainId']);
    chain='0x23f0';res=response();await scanner({method:'GET'},res);
    assert.equal(res.code,200);assert.equal(res.body.chainId,9200);
    assert.equal(res.body.totalPools,0);assert.deepEqual(res.body.pools,[]);
  }finally{globalThis.fetch=original}
});
