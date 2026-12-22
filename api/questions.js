import {authorize,questionWallet} from '../lib/guide.js';
import * as blob from '@vercel/blob';
import { knowledge } from '../lib/knowledge.js';
import { retrieve } from '../src/data/evidence.js';
import { questions, developerEvidence } from '../lib/questions.js';

export default async function handler(req,res) {
  res.setHeader('Cache-Control','no-store');
  if (!['GET','POST'].includes(req.method)) return res.status(405).end();
  try {
    const input=req.method==='GET'?{project:req.query.project,action:'list'}:req.body;
    if(input?.action==='knowledge-search') {
      if(!questionWallet(req))return res.status(403).json({error:'Connect and verify your wallet to ask free Guide questions.'});
      const {text,project}=input;
      if(typeof text!=='string'||!text.trim()||text.length>4000)
        return res.status(400).json({error:'Enter a question up to 4,000 characters.'});
      const {records,unsupported}=retrieve(text,project);
      const replies=unsupported?[]:await developerEvidence(records,text,blob);
      return res.status(200).json({replies});
    }
    const knowledgeAction=['knowledge-list','knowledge-save'].includes(input?.action);
    const needsAdmin=knowledgeAction||['admin-post','admin-reply'].includes(input?.action);
    const admin=needsAdmin?authorize(req,res):null;
    if(needsAdmin && !admin)return;
    if(knowledgeAction)return res.status(200).json(await knowledge(input,blob,admin));
    return res.status(200).json(await questions(input,blob,process.env,undefined,admin));
  } catch (error) {
    return res.status(error.publicStatus || 503).json({error:error.publicStatus ? error.message :
      'Could not update the discussion. Refresh and retry without paying again.'});
  }
}

