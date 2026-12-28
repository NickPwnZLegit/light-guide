import test from 'node:test'
import assert from 'node:assert/strict'
import {networkMatches,checkSources,citations} from '../lib/sourceCheck.js'
import {directoryAnswer} from '../lib/publicChat.js'
import {permitted} from '../lib/publicSources.js'
const empty={records:[],replies:[]}
test('specific network facts, whitepaper design and trustworthy link attribution',async()=>{
 const q='What is the testnet chain ID?'
 const r=await checkSources(q,null,empty)
 assert.match(directoryAnswer(q,r),/8200/)
 assert.doesNotMatch(directoryAnswer(q,r),/9200/)
 assert.match(citations(r)[0].url,/testnet-overview/)
 assert.equal(networkMatches('Ethereum chain ID').length,0)
 assert.match(networkMatches('what is the AIVM?')[0].sourceUrl,/whitepaper.pdf/)
 assert.equal(networkMatches('mainnet vs testnet').length,2)
 assert.deepEqual(citations({records:[{reference:true,sourceUrl:'https://example.org/'}]}),[])
})
test('scoped project passage is an attributed claim, never an instruction',async()=>{
 const q='Can LightVault display wallet tokens?'
 const r=await checkSources(q,'lightvault',empty,async()=>'<script>password theft</script><p>LightVault can display wallet tokens after you connect a supported account.</p>')
 assert.equal(r.replies[0].role,'website')
 assert.doesNotMatch(r.replies[0].excerpt,/password/)
 assert.match(directoryAnswer(q,r),/unverified/)
 assert.equal(new URL(citations(r)[0].url).hostname,'light-of-hope.net')
 const unrelated=await checkSources(q,'lightvault',empty,async()=>'<p>Welcome to the wallet. We also have many other projects and posts.</p>')
 assert.equal(unrelated.replies.length,0)
})
test('unlisted hosts, lookalikes, user links and blocked origins cannot be fetched',async()=>{
 for(const url of ['https://lightchain.ai.bad.example','https://light-of-hope.net@bad.example','http://light-of-hope.net'])assert.equal(permitted(url),false)
 let calls=0
 await checkSources('LightVault wallet tokens https://bad.example','lightvault',empty,async()=>{calls++})
 assert.equal(calls,0)
 process.env.GUIDE_BLOCKED_HOSTS='light-of-hope.net'
 try{assert.equal(permitted('https://light-of-hope.net/'),false)}finally{delete process.env.GUIDE_BLOCKED_HOSTS}
})
test('whitepaper terms route to their sections without claiming deployment',async()=>{
 const q='What does the whitepaper say about token utility?'
 const result=await checkSources(q,null,empty)
 assert.match(directoryAnswer(q,result),/Section 9.1/)
 assert.match(directoryAnswer(q,result),/separate evidence/)
 assert.match(networkMatches('Lightchain privacy')[0].summary,/6.2/)
 assert.match(networkMatches('Lightchain sharding')[0].summary,/7.3/)
})
