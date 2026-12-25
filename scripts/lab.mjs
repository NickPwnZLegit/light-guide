import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {BrowserProvider,ContractFactory} from 'ethers'
import {walletPayment} from '../src/data/finance.js'
import {createInvoice,settle} from '../lib/checkout.js'
const require=createRequire(import.meta.url)
const solc=require('solc'),ganache=require('ganache')
const source=readFileSync('contracts/GuideLab.sol','utf8')
const output=JSON.parse(solc.compile(JSON.stringify({language:'Solidity',sources:{'Lab.sol':{content:source}},settings:{evmVersion:'shanghai',outputSelection:{'*':{'*':['abi','evm.bytecode.object']}}}})))
if(output.errors?.some(e=>e.severity==='error'))throw Error(JSON.stringify(output.errors))
const code=output.contracts['Lab.sol'].GuideLab
const raw=ganache.provider({chain:{chainId:31337},logging:{quiet:true}})
const provider=new BrowserProvider(raw)
provider.pollingInterval=50
const sender=await provider.getSigner(),addresses=await raw.request({method:'eth_accounts'})
const lab=await new ContractFactory(code.abi,code.evm.bytecode.object,sender).deploy(addresses.slice(1,6))
await lab.waitForDeployment()
const invoice=createInvoice({chainId:31337,prices:{chat:'0.00001'},contract:lab.target},addresses[0],'chat')
const hash=await walletPayment(raw,invoice)
const rpc=(method,params)=>raw.request({method,params})
const receipt=await rpc('eth_getTransactionReceipt',[hash])
assert.equal(receipt.status,'0x1')
let saved=false
const db={put:async()=>{if(saved)throw Error('duplicate');saved=true}}
await settle(invoice,hash,rpc,db)
await assert.rejects(settle(invoice,hash,rpc,db),/duplicate/)
await assert.rejects(settle({...invoice,value:'1'},hash,rpc,db),/mismatch/)
assert.equal(await lab.credit(addresses[1]),4000000000000n)
await (await lab.lock(30,false,{value:100})).wait()
await assert.rejects(lab.unlock.staticCall())
await (await lab.sponsor(invoice.reference,10,{value:1000})).wait()
await (await lab.reward(invoice.reference,addresses[6])).wait()
assert.equal(await lab.credit(addresses[6]),90n)
await assert.rejects(lab.reward.staticCall(invoice.reference,addresses[6]))
await rpc('evm_increaseTime',[31*86400]);await rpc('evm_mine',[])
await (await lab.unlock()).wait()
await (await lab.reclaim(invoice.reference)).wait()
assert.equal(await lab.credit(addresses[0]),910n)
await (await lab.withdraw()).wait()
assert.equal(await lab.credit(addresses[0]),0n)
const target=addresses[7]
await assert.rejects(lab.donate.staticCall(invoice.reference,target,{value:500}))
await assert.rejects(lab.connect(await provider.getSigner(1)).verify.staticCall(invoice.reference,target,4000000000))
await (await lab.verify(invoice.reference,target,4000000000)).wait()
await assert.rejects(lab.donate.staticCall(invoice.reference,addresses[6],{value:500}))
const balance=async()=>BigInt(await rpc('eth_getBalance',[target,'latest']))
const before=await balance()
await (await lab.donate(invoice.reference,target,{value:500})).wait()
assert.equal(await balance()-before,500n)
await (await lab.verify(invoice.reference,target,0)).wait()
await assert.rejects(lab.donate.staticCall(invoice.reference,target,{value:500}))
await raw.disconnect()
console.log('Local EVM checks passed')
