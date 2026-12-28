import {test} from 'node:test';
import assert from 'node:assert/strict';
import {projects} from '../src/data/projects.js';
import {categories} from '../src/data/categories.js';
import {retrieve} from '../src/data/evidence.js';
import {jobProof} from '../src/data/proof.js';
import submissions from '../api/submissions.js';
import upload from '../api/submission-upload.js';
import download from '../api/submission-file.js';
test('each project resolves to the correct directory context',()=>{
  assert.equal(new Set(projects.map(p=>p.id)).size,projects.length);
  for (const p of projects) {
    assert.equal(retrieve('What is planned?',p.id).records[0],p);
    assert.ok(p.categoryIds.every(id=>categories.some(c=>c.id===id)),p.id);
    if (p.website) assert.equal(new URL(p.website).protocol,'https:');
  }
});
test('sample separates networks, unsupported questions cannot become live claims',()=>{
 const result=retrieve('What is the difference between Lightchain Mainnet and Testnet?');
 assert.deepEqual(result.records.map(r=>r.id),[undefined,'lcai-faucet','lightchain-explorer']);
 assert.equal(retrieve('Is this safe to buy today?').unsupported,true);
 assert.equal(retrieve('zzzzzzzzz').records.length,0);
});
test('export requires provider evidence and strips session metadata',()=>{
 assert.equal(jobProof({lightchain:{tx_hash:'bad'}},'sample'),null);
 const data=jobProof({lightchain:{job_id:22,session_id:'private'},model:'actual'},'requested');
 assert.equal(data.model,'actual');
 assert.equal(data.job_id,'22');
 assert.ok(!('session_id' in data));
});
test('a completion ID or transaction alone cannot stand in for a provider job ID',()=>{
 assert.equal(jobProof({id:'completion-only',lightchain:{job_id:'invalid id'}},'test'),null);
 const proof=jobProof({lightchain:{tx_hash:'0x'+'ab'.repeat(32)}},'test');
 assert.equal(proof.job_id,null);
});
test('intake and both reviewer endpoints stay closed by default',async()=>{
 for(const k of ['PROJECT_SUBMISSIONS_ENABLED','LIGHTCHAIN_REVIEW_TOKEN','GUIDE_DEVELOPER_REVIEW_TOKEN']) delete process.env[k];
 for(const handler of [submissions,upload,download]){
   const res={setHeader(){},status(code){this.code=code;return this},json(body){this.body=body}};
   await handler({method:handler===download?'GET':'POST',query:{role:'developer'},headers:{}},res);
   assert.equal(res.code,503);
 }
});


test('project metadata differentiates content creators, gaming creators and identity topics',()=>{
  assert.equal(retrieve('Where can I become a content creator?').records[0].id,'light-of-hope-social');
  assert.equal(retrieve('How can I use the gaming emulator?').records[0].id,'pwnz');
  assert.equal(retrieve('What is Eden RealID?').records[0].id,'edennetwork');
});
