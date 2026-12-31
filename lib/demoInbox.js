import {createHmac} from 'node:crypto'
import {questionWallet,demoSession,login} from './guide.js'
import {demoWallet} from '../src/data/reviewDemo.js'
const prefix='guide-demo-inbox/v1/'
const types={'text/plain':null,'application/pdf':'255044462d','image/jpeg':'ffd8ff','image/png':'89504e470d0a1a0a','image/webp':'52494646'}
const validId=id=>typeof id==='string'&&/^\d{4}-\d\d-\d\d-[a-f0-9]{64}$/.test(id)
export function application(body){
 const {name,description,network,files,consent}=body
 if(consent!==true||typeof name!=='string'||!name.trim()||name.length>100||typeof description!=='string'||!description.trim()||description.length>2000||
 !['Mainnet','Testnet'].includes(network)||!Array.isArray(files)||!files.length||files.length>5)return null
 let size=0
 const documents=[]
 for(const file of files){
   if(!file||typeof file.name!=='string'||!file.name.trim()||file.name.length>180||typeof file.type!=='string'||!Object.hasOwn(types,file.type)||typeof file.data!=='string'||file.data.length>2800000)return null
   const bytes=Buffer.from(file.data,'base64')
   size+=bytes.length
   if(!bytes.length||size>2097152||bytes.toString('base64')!==file.data)return null
   if(types[file.type]&&!bytes.subarray(0,10).toString('hex').startsWith(types[file.type]))return null
   if(file.type==='image/webp'&&bytes.toString('ascii',8,12)!=='WEBP')return null
   if(file.type==='text/plain'&&bytes.includes(0))return null
   documents.push({name:file.name,type:file.type,data:file.data})
 }
 return {name:name.trim(),description:description.trim(),network,files:documents}
}
export async function demoInbox(req,res,store){
 const send=(code,data)=>res.status(code).json(data)
 const deny=()=>send(403,{error:'Verify the demo owner wallet again.'})
 if(process.env.VERCEL_ENV!=='preview')return send(404,{error:'Preview only.'})
 const body=req.body||{}, action=req.query.demo
 const privateRead={access:'private',useCache:false}
 const write={access:'private',addRandomSuffix:false,allowOverwrite:false,contentType:'application/json'}
 if(action==='login'&&req.method==='POST'){
   try{const signed=await login(req,store,'demo');return signed?send(200,signed):deny()}catch{return deny()}
 }
 if(action==='submit'&&req.method==='POST'){
   const wallet=questionWallet(req)
   if(!wallet)return send(403,{error:'Verify your wallet to send the demo.'})
   const data=application(body)
   if(!data)return send(400,{error:'Check the form and attach 1–5 supported files, up to 2 MB combined.'})
   const date=new Date().toISOString()
   const id=date.slice(0,10)+'-'+createHmac('sha256',process.env.BLOB_READ_WRITE_TOKEN).update('demo:'+date.slice(0,10)+wallet.toLowerCase()).digest('hex')
   const path=prefix+id+'.json'
   if(await store.get(path,privateRead))return send(409,{error:'One demo per wallet per UTC day.'})
   await store.put(path,JSON.stringify({...data,date,id,status:'New'}),write)
   return send(201,{received:true})
 }
 if(!demoSession(req))return deny()
 return manageDemo(req,res,store)
}

// Only reachable through the dedicated signed preview session.
export async function manageDemo(req,res,store){
 const send=(code,data)=>res.status(code).json(data)
 const action=req.query.demo,body=req.body||{}
 const privateRead={access:'private',useCache:false}
 if(action==='list'&&req.method==='GET'){
   const cursor=req.query.cursor
   const page=await store.list({prefix,limit:10,...(typeof cursor==='string'?{cursor}:{})})
   const rows=[]
   for(const b of page.blobs){
     if(!b.pathname.startsWith(prefix))continue
     const id=b.pathname.slice(prefix.length,-5)
     if(!validId(id))continue
     const doc=await store.get(b.pathname,privateRead)
     if(!doc)continue
     const item=await new Response(doc.stream).json()
     if(!item.deleted)rows.push({id,name:item.name,status:item.status,date:item.date,count:item.files.length})
   }
   return send(200,{rows,cursor:page.hasMore?page.cursor:null})
 }
 const id=req.query.id
 if(!validId(id))return send(400,{error:'Invalid reference.'})
 const path=prefix+id+'.json'
 const file=await store.get(path,privateRead)
 if(!file)return send(404,{error:'Application unavailable.'})
 const item=await new Response(file.stream).json()
 if(item.deleted)return send(404,{error:'Application removed.'})
 if(action==='item'&&req.method==='GET')return send(200,item)
 if(action==='item'&&req.method==='PATCH'&&['Reviewed','Needs changes','Declined','Remove'].includes(body.status)){
   const updated=body.status==='Remove'?{deleted:true}:{...item,status:body.status}
   await store.put(path,JSON.stringify(updated),{access:'private',addRandomSuffix:false,contentType:'application/json',ifMatch:file.blob.etag})
   return send(200,{saved:true})
 }
 return send(400,{error:'Unknown demo action.'})
}
