export const forge='0xb4ba841e14943184840a939134ffc5c8ab9403e1'
export function message(origin,{token,issued,question,learn,text,wallet}){
 return ['Light Guide · Publish public '+(question?'creator reply':'question'),
 origin,'Lightchain Mainnet 9200','Forge '+forge,'Token '+token,'Wallet '+wallet,
 'Thread '+(question||'new'),'Intelligence '+(learn?'yes':'no'),'Issued '+issued,
 'No transaction or spending approval.', '',text].join('\n')
}
