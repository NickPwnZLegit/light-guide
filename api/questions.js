import * as blob from '@vercel/blob';
import { questions } from '../lib/questions.js';

export default async function handler(req,res) {
  res.setHeader('Cache-Control','no-store');
  if (!['GET','POST'].includes(req.method)) return res.status(405).end();
  try {
    const input=req.method==='GET'?{project:req.query.project,action:'list'}:req.body;
    return res.status(200).json(await questions(input,blob));
  } catch (error) {
    return res.status(error.publicStatus || 503).json({error:error.publicStatus ? error.message :
      'Could not update the discussion. Refresh and retry without paying again.'});
  }
}
