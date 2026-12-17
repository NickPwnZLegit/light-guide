import { get } from '@vercel/blob';
import { timingSafeEqual } from 'node:crypto';
function send(res,status,body){return res.status(status).json(body);}
function authorized(req,role){
  const expected=role==='developer'?process.env.GUIDE_DEVELOPER_REVIEW_TOKEN:process.env.LIGHTCHAIN_REVIEW_TOKEN;
  if(!expected||expected.length<24)return false;
  const supplied=String(req.headers.authorization||'').replace(/^Bearer\\s+/i,'');
  const a=Buffer.from(supplied),b=Buffer.from(expected);
  return a.length===b.length&&timingSafeEqual(a,b);
}
export default async function handler(req,res){
  res.setHeader('Cache-Control','no-store');
  if(req.method!=='GET')return send(res,405,{error:'Method not allowed'});
  const role=String(req.query?.role||'');
  if(!['developer','lightchain'].includes(role))return send(res,400,{error:'Reviewer role is required.'});
  if(!authorized(req,role))return send(res,401,{error:'Reviewer access denied.'});
  const pathname=String(req.query?.pathname||'');
  if(!/^submissions\\/[0-9a-f-]{36}\\/files\\/[a-zA-Z0-9._-]{1,140}$/i.test(pathname))return send(res,400,{error:'Invalid private file reference.'});
  try{
    const result=await get(pathname,{access:'private',useCache:false});
    if(!result||result.statusCode!==200)return send(res,404,{error:'File not found.'});
    const name=pathname.split('/').pop().replace(/[^a-zA-Z0-9._-]/g,'_');
    res.setHeader('Content-Type',result.blob.contentType||'application/octet-stream');
    res.setHeader('Content-Disposition','attachment; filename="'+name+'"');
    res.setHeader('X-Content-Type-Options','nosniff');
    return result.stream.pipe(res);
  }catch(error){
    console.error('private review file fetch failed',error);
    return send(res,404,{error:'File not found.'});
  }
}
