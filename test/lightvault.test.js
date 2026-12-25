import test from 'node:test';
import assert from 'node:assert/strict';
import {retrieve,explain,network} from '../src/data/evidence.js';
import {resolveEvidence} from '../lib/questions.js';
import {sourceLinks,linkedEvidence,publicIPv4,publicText} from '../lib/publicSources.js';
const db={get:async()=>null,list:async()=>({blobs:[],hasMore:false})};
test('LightVault feature questions have deployed source without personal balance claims',async()=>{
 const question='Can I currently see my tokens in the wallet?';
 const r=await resolveEvidence(question,'lightvault',db);
 assert.equal(r.unsupported,false);
 assert.equal(r.records[0].id,'lightvault');
 assert.equal((await resolveEvidence('What tokens are currently supported in LightVault?',undefined,db)).records[0].id,'lightvault');
 assert.match(explain(question,r.records),/USDC on Ethereum and LOH on Cronos/);
 assert.match(network(r.records[0]),/production UI/);
 assert.equal(r.records[0].sourceUrl,'https://light-of-hope.net/#/wallet');
 for(const q of ['How much is my balance?','Can I see my balance?','Can I safely buy tokens?','What is the current token price?'])assert.equal(retrieve(q,'lightvault').unsupported,true,q);
});
test('project link evidence stays scoped and does not trust arbitrary user URLs',async()=>{
 const links=sourceLinks([{id:'lightvault',website:'https://127.0.0.1/'}]);
 assert.ok(links.every(l=>l.url.startsWith('https://light-of-hope.net/')));
 const r=await linkedEvidence([{id:'lightvault'}],'wallet tokens',async()=>'<script>private script tokens</script><main>LightVault wallet tokens can be displayed using connected browser wallets on a supported selected network.</main>');
 assert.ok(r.length);
 assert.ok(r.every(x=>x.role==='website'&&x.project==='lightvault'&&!x.excerpt.includes('private script')));
 assert.deepEqual(await linkedEvidence([{id:'lightvault'}],'wallet',async()=>{throw Error('offline')}),[]);
 assert.equal(publicText('<style>hidden</style><p>Readable text</p>'),'Readable text');
 for(const ip of ['127.0.0.1','10.10.10.10','169.254.169.254','192.168.1.1','172.31.0.1','100.64.1.2','224.0.0.1','0.0.0.0'])assert.equal(publicIPv4(ip),false,ip);
 assert.equal(publicIPv4('8.8.8.8'),true);
});
