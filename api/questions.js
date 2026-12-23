import {authorize,questionWallet,originFor} from '../lib/guide.js';
import * as blob from '@vercel/blob';
import {progress} from '../lib/badges.js';
import {recordQuestion} from '../lib/journey.js';
import { knowledge } from '../lib/knowledge.js';
import { questions, resolveEvidence } from '../lib/questions.js';

export default async function handler(req,res) {
  res.setHeader('Cache-Control','no-store');
  if (!['GET','POST'].includes(req.method)) return res.status(405).end();
  try {
    const input=req.method==='GET'?{project:req.query.project,action:'list'}:req.body;
    if(['knowledge-search','knowledge-evaluate'].includes(input?.action)) {
      const evaluation=input.action==='knowledge-evaluate';if(evaluation&&!authorize(req,res))return;
      const wallet=questionWallet(req);
      if(!wallet)return res.status(403).json({error:'Connect and verify your wallet to ask free Guide questions.'});
      const {text,project}=input;
      if(typeof text!=='string'||!text.trim()||text.length>4000)
        return res.status(400).json({error:'Enter a question up to 4,000 characters.'});
      const result=await resolveEvidence(text,project,blob);
      if(!evaluation&&!result.unsupported&&result.records.length)await Promise.all([recordQuestion(blob,wallet,text).catch(()=>{}),progress(blob,wallet,text,result.records[0]?.id||project).catch(()=>{})]);
      return res.status(200).json(result);
    }
    const knowledgeAction=['knowledge-list','knowledge-save'].includes(input?.action);
    const needsAdmin=knowledgeAction||['admin-post','admin-reply'].includes(input?.action);
    const admin=needsAdmin?authorize(req,res):null;
    if(needsAdmin && !admin)return;
    if(knowledgeAction)return res.status(200).json(await knowledge(input,blob,admin));
    const origin=input?.action==='reply'?originFor(req):null;
    if(input?.action==='reply'&&!origin)return res.status(403).json({error:'Open the Guide on its verified domain and sign again.'});
    return res.status(200).json(await questions(input,blob,origin?{...process.env,GUIDE_AI_ORIGIN:origin}:process.env,undefined,admin));
  } catch (error) {
    return res.status(error.publicStatus || 503).json({error:error.publicStatus ? error.message :
      'Could not update the discussion. Refresh and retry without paying again.'});
  }
}

