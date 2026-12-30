import {timingSafeEqual} from 'node:crypto'
import {getAddress} from 'ethers'
import {authorize} from './guide.js'

export function isOwner(address){
 try{return getAddress(address)===getAddress(process.env.GUIDE_SUBMISSION_OWNER)}
 catch{return false}
}

export function reviewer(req,res,role){
 if(role==='developer'){
   if(!isOwner(process.env.GUIDE_SUBMISSION_OWNER)){
     res.status(503).json({error:'Administrator inbox is not configured.'})
     return false
   }
   const session=authorize(req,res)
   if(!session)return false
   if(isOwner(session.address))return true
 }else if(role==='lightchain'){
   const secret=process.env.LIGHTCHAIN_REVIEW_TOKEN
   if(!secret||secret.length<32){
     res.status(503).json({error:'Team review is not configured.'})
     return false
   }
   const token=req.headers.authorization?.match(/^Bearer (\S+)$/)?.[1]||''
   const a=Buffer.from(token),b=Buffer.from(secret)
   if(a.length===b.length&&timingSafeEqual(a,b))return true
 }
 res.status(403).json({error:'This credential cannot review submissions in this role.'})
 return false
}

export function reviewStatus(owner,team){
 if(owner?.decision==='reject'||team?.decision==='reject')return 'rejected'
 return owner?.decision==='approve'&&owner?.method==='owner-wallet'&&isOwner(owner.address)&&
   team?.decision==='approve'?'approved':'pending'
}
