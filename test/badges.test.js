import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Wallet} from 'ethers';
import {advance,summary,progress} from '../lib/badges.js';
import {authorize,login,badgeWallet} from '../lib/guide.js';
import {retrieve,explain} from '../src/data/evidence.js';

process.env.BLOB_READ_WRITE_TOKEN='test-storage';
const day=86400000;
function five(s,d){
  for(let i=0;i<5;i++)assert.ok(advance(s,'What does LightVault do '+i,'lightvault',d*day));
}
test('daily uniqueness, weekly thresholds, category levels and missed days',()=>{
  const s={};
  five(s,1);
  assert.equal(advance(s,' WHAT does LightVault do 0?!','lightvault',day),false);
  assert.ok(summary(s,day).badges.includes('Daily Five'));
  for(let d=2;d<=6;d++)five(s,d);
  assert.ok(!summary(s,6*day).badges.includes('Weekly Streak'));
  five(s,7);
  const report=summary(s,7*day);
  assert.ok(report.badges.includes('Weekly Streak'));
  assert.ok(report.badges.some(x=>x.endsWith('· 25')));
  assert.equal(summary(s,8*day).today,0);
  assert.equal(summary(s,9*day).streak,0);
  five(s,9);
  assert.equal(summary(s,9*day).streak,1);
  assert.equal(summary(s,9*day).best,7);
});
test('five suggested free prompts qualify, unknown and unsafe requests excluded',()=>{
  const s={};
  for(const q of ['What is the difference between Lightchain Mainnet and Testnet?','Gaming communities','How do I submit?','What is LightVault?','Explore the DEX scanner']) assert.ok(advance(s,q));
  assert.ok(summary(s).badges.includes('Network Navigator'));
  assert.equal(advance(s,'is it safe to buy?'),false);
  assert.equal(advance(s,'zzzzzz'),false);
  const answer=explain('',retrieve('test net versus main net').records);
  for(const term of ['8200','9200','faucet','gas','cannot','Example'])assert.ok(answer.includes(term));
});
test('achievement login grants no admin scope and progress is wallet specific',async()=>{
  const a=Wallet.createRandom(),b=Wallet.createRandom();
  const files=new Map();
  const storage={get:async k=>files.has(k)?{stream:files.get(k),blob:{etag:'v'}}:null,
    put:async(k,v)=>files.set(k,v)};
  process.env.GUIDE_AI_ORIGIN='https://guide.example';
  process.env.GUIDE_AI_WALLETS=JSON.stringify({creator:[a.address]});
  const headers={host:'guide.example',origin:process.env.GUIDE_AI_ORIGIN};
  const {challenge,message}=await login({headers,body:{address:a.address}},storage,true);
  const body={challenge,signature:await a.signMessage(message)};
  assert.equal(await login({headers,body},storage),null);
  const {token}=await login({headers,body},storage,true);
  headers.authorization='Bearer '+token;
  assert.equal(badgeWallet({headers}),a.address);
  assert.equal(authorize({headers},{status(){return this},json(){}}),null);
  await progress(storage,a.address,'What is LightVault?');
  assert.equal((await progress(storage,a.address)).total,1);
  assert.equal((await progress(storage,b.address)).total,0);
  assert.ok(!JSON.stringify([...files]).includes('What is LightVault?'));
});
