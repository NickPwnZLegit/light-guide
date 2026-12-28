export const utcDay=(now=Date.now())=>new Date(now).toISOString().slice(0,10)
export const archive='guide-public-chat/v2/'
export const allowances='guide-ai/allowances/'
export const maxSponsored=5

// Only server-generated daily records are eligible. Never accept a path or cutoff from HTTP.
export async function purgeExpired(storage,now=Date.now()){
 const day=utcDay(now)
 let deleted=0
 for(const prefix of [archive,allowances,'guide-public-chat/v1/','guide-ai/days/']){
  let cursor
  do{
   const page=await storage.list({prefix,cursor,limit:500})
   const expired=page.blobs.map(b=>b.pathname).filter(key=>{
    if(!key.startsWith(prefix))return false
    const rest=key.slice(prefix.length)
    if(prefix==='guide-public-chat/v1/'){
      const match=rest.match(/^(\d{13})-[a-f0-9-]{36}\.json$/)
      return !!match&&utcDay(9999999999999-Number(match[1]))<day
    }
    const date=rest.slice(0,10)
    if(!/^\d{4}-\d\d-\d\d$/.test(date)||date>=day)return false
    const suffix=rest.slice(10)
    if(prefix===archive)return /^\/\d{13}-[a-f0-9-]{36}\.json$/.test(suffix)
    if(prefix===allowances)return /^\/(sponsored|free-[a-f0-9]{2})\.json$/.test(suffix)
    return suffix==='.json'
   })
   if(expired.length)await storage.del(expired)
   deleted+=expired.length
   cursor=page.hasMore?page.cursor:null
  }while(cursor)
 }
 return deleted
}
