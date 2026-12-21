import * as blob from '@vercel/blob';
import {badgeWallet,login} from '../lib/guide.js';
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
    const address=badgeWallet(req);
    if(!address)return res.status(403).json({error:'Sign in to sync achievements.'});
    const {text,project}=req.body||{};
    if((text!==undefined && (typeof text!=='string'||text.length>4000)) ||
       (project!==undefined&&!projects.some(p=>p.id===project)))return res.status(400).json({error:'Invalid question.'});
    return res.status(200).json(await progress(blob,address,text,project));
  }catch{return res.status(503).json({error:'Achievement sync unavailable. Try again later.'})}
}
