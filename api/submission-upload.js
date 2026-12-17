import { handleUpload } from '@vercel/blob/client';
const MAX_FILE_BYTES = 10 * 1024 * 1024;
const ALLOWED_TYPES = ['image/jpeg','image/png','image/webp','application/pdf','text/plain'];
function send(res,status,body){return res.status(status).json(body);}
export default async function handler(req,res){
  res.setHeader('Cache-Control','no-store');
  if(req.method!=='POST') return send(res,405,{error:'Method not allowed'});
  try{
    const body=typeof req.body==='string'?JSON.parse(req.body):(req.body||{});
    const result=await handleUpload({
      request:req,
      body,
      onBeforeGenerateToken:async(pathname,clientPayload)=>{
        let payload={};
        try{payload=JSON.parse(clientPayload||'{}');}catch{}
        const id=String(payload.submissionId||'');
        if(!/^[0-9a-f-]{36}$/i.test(id)||!pathname.startsWith('submissions/'+id+'/files/')) throw new Error('Invalid submission upload path.');
        const type=String(payload.contentType||'');
        const size=Number(payload.size);
        if(!ALLOWED_TYPES.includes(type)||!Number.isInteger(size)||size<1||size>MAX_FILE_BYTES) throw new Error('File type or size is not allowed.');
        return {
          allowedContentTypes:[type],
          maximumSizeInBytes:MAX_FILE_BYTES,
          validUntil:Date.now()+10*60*1000,
          addRandomSuffix:true,
          allowOverwrite:false,
          tokenPayload:JSON.stringify({submissionId:id,contentType:type,size})
        };
      },
      onUploadCompleted:async({blob,tokenPayload})=>{
        let payload={};
        try{payload=JSON.parse(tokenPayload||'{}');}catch{}
        if(!blob.pathname.startsWith('submissions/'+payload.submissionId+'/files/')) throw new Error('Upload path verification failed.');
        if(blob.contentType!==payload.contentType) throw new Error('Uploaded content type did not match.');
      }
    });
    return send(res,200,result);
  }catch(error){
    console.error('private blob upload handler',error);
    return send(res,400,{error:error?.message||'Unable to authorize upload.'});
  }
}
