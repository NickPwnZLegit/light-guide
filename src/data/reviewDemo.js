import {sha256,toUtf8Bytes,verifyMessage,hexlify,randomBytes} from 'ethers'

// Presentation gate for synthetic examples only. Never use this for API permissions.
const demoId='0xf1fdc3f830c999a46fade84f008474215f9c00c162764fa1f32593d599d76b00'
export const demoWallet=address=>sha256(toUtf8Bytes(address.toLowerCase()))===demoId
export async function verifyDemo({address,wallet},origin){
 const text=['Light Guide · Practice inbox only',origin,'This confirms control for a local demo. No payment, publication or administrator rights.',hexlify(randomBytes(24))].join('\n')
 const sig=await wallet.request({method:'personal_sign',params:[hexlify(toUtf8Bytes(text)),address]})
 return verifyMessage(text,sig).toLowerCase()===address.toLowerCase()
}
export const samples=[
 {name:'Orbit Lessons',topic:'Education',network:'Testnet',description:'Interactive lessons about using a test wallet. The sample includes a walkthrough and a test deployment.'},
 {name:'Beacon Explorer',topic:'Network tools',network:'Mainnet',description:'A read-only dashboard for network activity. The applicant still needs to provide a deployment reference.'}
]

// Practice transitions only. A simulated outcome never enters the real reviewer API.
export const steps={
 draft:{'Submit sample':'inbox'},
 inbox:{'Recommend':'team','Request changes':'revision','Decline':'declined'},
 revision:{'Submit revised sample':'inbox'},
 team:{'Simulate second approval':'eligible','Simulate return':'revision','Simulate rejection':'declined'},
 eligible:{'Preview listing':'preview'},
 preview:{},declined:{}
}
export function advance(stage,action){
 if(!Object.hasOwn(steps,stage)||!Object.hasOwn(steps[stage],action))throw Error('Step unavailable')
 return steps[stage][action]
}
