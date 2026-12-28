import {metadataFromURI} from '../lib/forgeKnowledge.js';
import {catalog,details,discussion,confirmCreator} from "../lib/forge.js"
import {recipient} from '../lib/donations.js'
import {closed} from '../lib/checkout.js';
import {authorize,questionWallet,originFor} from '../lib/guide.js';
import * as blob from '@vercel/blob';
import {progress} from '../lib/badges.js';
import {recordQuestion,projectPublic} from '../lib/journey.js';
import { knowledge } from '../lib/knowledge.js';
import { questions, resolveEvidence, publicSearch } from '../lib/questions.js';

export default async function handler(req,res) {
  res.setHeader('Cache-Control','no-store');
  if (!['GET','POST'].includes(req.method)) return res.status(405).end();
  try {
    if(req.method==='GET'&&req.query.forge==='feed')return res.status(200).json(await catalog());
    const input=req.method==='GET'? (req.query.forge==='details'?{action:'forge-details',token:req.query.token}:req.query.forge==='list'?{action:'forge-list',token:req.query.token}:{project:req.query.project,action:'list'}):req.body;
    if(["forge-feed","forge-list","forge-post","forge-details"].includes(input?.action)){
      const feed=await catalog();
      if(input.action==="forge-feed")return res.status(200).json(feed);
      const coin=feed.coins.find(c=>c.token===input.token);
      if(!coin)return res.status(404).json({error:"Unknown Forge token."});
      if(input.action==='forge-post')await confirmCreator(coin);
      if(input.action==="forge-details"){const {metadataURI,...publicDetails}=await details(coin,input.wallet);return res.status(200).json({...publicDetails,creatorMetadata:await metadataFromURI(metadataURI)});}
      return res.status(200).json(await discussion(input,coin,blob,originFor(req)));
    }
    if(input?.action==='project-public')return res.status(200).json(await projectPublic(input.project,blob));
    if(input?.action==='public-search')return res.status(200).json(await publicSearch(input.text,blob));
    if(input?.action==='donation-status')return res.status(200).json({...closed,recipient:recipient(input.project)});
    if(['donate','prepare','submit','checkout','settle','swap','stake','withdraw'].includes(input?.action))return res.status(423).json({...closed,error:closed.reason});
    if(['knowledge-search','knowledge-evaluate'].includes(input?.action)) {
      const evaluation=input.action==='knowledge-evaluate';if(evaluation&&!authorize(req,res))return;
      const wallet=questionWallet(req);
      if(!wallet)return res.status(403).json({error:'Connect and verify your wallet to ask free Guide questions.'});
      const {text,project}=input;
      if(typeof text!=='string'||!text.trim()||text.length>4000)
        return res.status(400).json({error:'Enter a question up to 4,000 characters.'});
      const result=await resolveEvidence(text,project,blob,{enableForge:true});
      if(!evaluation&&!result.records[0]?.route?.startsWith('#finance')&&!result.unsupported&&result.records.length)await Promise.all([recordQuestion(blob,wallet,text).catch(()=>{}),progress(blob,wallet,text,result.records[0]?.id||project).catch(()=>{})]);
      return res.status(200).json(result);
    }
    const knowledgeAction=['knowledge-list','knowledge-save'].includes(input?.action);
    const needsAdmin=knowledgeAction||['admin-post','admin-reply'].includes(input?.action);
    const admin=needsAdmin?authorize(req,res):null;
    if(needsAdmin && !admin)return;
    if(knowledgeAction)return res.status(200).json(await knowledge(input,blob,admin));
    const origin=input?.action==='reply'?originFor(req):null;
    if(input?.action==='reply'&&!origin)return res.status(403).json({error:'Open the Guide on its verified domain and sign again.'});
    return res.status(200).json(await questions(input,blob,origin?{...process.env,GUIDE_AI_ORIGIN:origin}:{...process.env,GUIDE_QUESTIONS_ENABLED:'false'},undefined,admin));
  } catch (error) {
    return res.status(error.publicStatus || 503).json({error:error.publicStatus ? error.message :
      'Could not update the discussion. Refresh and retry without paying again.'});
  }
}

