import {isOwner} from '../lib/submissionReview.js';
import * as blob from '@vercel/blob';
import {badgeWallet,login,questionWallet,authorize} from '../lib/guide.js';
import {journey} from '../lib/journey.js';
import {progress} from '../lib/badges.js';
import {projects} from '../src/data/projects.js';

export default async function handler(req,res){
  res.setHeader('Cache-Control','no-store');
  if(req.method!=='POST')return res.status(405).end();
  try {
    if(req.body?.action==='login'){
      const result=await login(req,blob,true);
      if(result)return res.status(200).json(result);
      return res.status(403).json({error:'Please sign again on the Guide deployment URL.'});
    }
    if(typeof req.body?.action==='string'&&(req.body.action.startsWith('v5-')||req.body.action.startsWith('v7-'))){
      const input=req.body;
      const publicAction=['v5-public','v5-board','v7-metrics'].includes(input.action);
      const adminAction=['v7-review','v7-review-list','v5-stats','v5-announce','v5-review-list','v5-review','v5-quest-create'].includes(input.action);
      const admin=adminAction?authorize(req,res):null;
      if(adminAction&&!admin)return;
      if(adminAction&&/^v[57]-review/.test(input.action)&&!isOwner(admin.address))
        return res.status(403).json({error:'Only the designated administrator can review submissions.'});
      const result=await journey(input,blob,publicAction?null:questionWallet(req),admin);
      return res.status(200).json(result);
    }
    const address=questionWallet(req);
    if(!address)return res.status(403).json({error:'Sign in to sync achievements.'});
    const {text,project}=req.body||{};
    if((text!==undefined && (typeof text!=='string'||text.length>4000)) ||
       (project!==undefined&&!projects.some(p=>p.id===project)))return res.status(400).json({error:'Invalid question.'});
    return res.status(200).json(await progress(blob,address));
  }catch(e){return res.status(e.publicStatus||503).json({error:e.publicStatus?e.message:'Achievement sync unavailable. Try again later.'})}
}

