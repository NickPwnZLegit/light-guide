import {getAddress,ZeroAddress} from 'ethers'
import {allowsDonationPreview} from '../src/data/projects.js'
// Maintainer-controlled record after independent ownership and payout verification.
// No directory fallback, default recipient or browser override.
const registry=Object.freeze({})
export function recipient(project,records=registry,now=Date.now()){
 const entry=Object.hasOwn(records,project)&&records[project]
 if(!allowsDonationPreview(project)||!entry||entry.project!==project||entry.active!==true||
    entry.projectVerified!==true||entry.walletVerified!==true||entry.chainId!==9200||
    !Number.isSafeInteger(entry.expires)||entry.expires<=now||!entry.reviewId)return null
 try{const wallet=getAddress(entry.wallet);return wallet===ZeroAddress?null:wallet}catch{return null}
}
