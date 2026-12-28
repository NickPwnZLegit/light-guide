export const utcDay=(now=Date.now())=>new Date(now).toISOString().slice(0,10)
export const archive='guide-public-chat/v2/'
export const directory='guide-public-chat/v3/directory/'
export const sponsored='guide-public-chat/v3/sponsored/'
export const lifetime=86400000
export const allowances='guide-ai/allowances/'
export const maxSponsored=5

// Only server-generated daily records are eligible. Never accept a path or cutoff from HTTP.
export async function purgeExpired(storage,now=Date.now()){
 const day=utcDay(now)
 let deleted=0
 for(const prefix of [sponsored,archive,allowances,'guide-public-chat/v1/','guide-ai/days/']){
  let cursor
  do{
   const page=await storage.list({prefix,cursor,limit:500})
   const expired=[]
   for(const {pathname:key} of page.blobs){
    if(!key.startsWith(prefix))continue
    const rest=key.slice(prefix.length)
    if(prefix===allowances||prefix==='guide-ai/days/'){
      const suffix=rest.slice(10)
      if(/^\d{4}-\d\d-\d\d/.test(rest)&&rest.slice(0,10)<day&&
        (prefix===allowances?/^\/(sponsored|free-[a-f0-9]{2})\.json$/.test(suffix):suffix==='.json'))expired.push(key)
      continue
    }
    const name=prefix===archive?rest.replace(/^\d{4}-\d\d-\d\d\//,''):rest
    const match=name.match(/^(\d{13})-[a-f0-9-]{36}\.json$/)
    if(!match||9999999999999-Number(match[1])+lifetime>now)continue
    if(prefix!==sponsored){
      // Old files mixed both services. Never assume an unknown file is paid.
      const file=await storage.get(key,{access:'private',useCache:false})
      if(!file)continue
      let row
      try{row=await new Response(file.stream).json()}catch{continue}
      if(row.kind!=='Sponsored'||!Number.isSafeInteger(row.date)||row.date+lifetime>now)continue
    }
    expired.push(key)
   }
   if(expired.length)await storage.del(expired)
   deleted+=expired.length
   cursor=page.hasMore?page.cursor:null
  }while(cursor)
 }
 return deleted
}
