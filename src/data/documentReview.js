const rules=[
 ['Integration',/\b(lightchain|lcai|aivm)\b/i],
 ['Deployment',/\b(deploy\w*|contract|chain id|transaction|explorer)\b/i],
 ['Testing',/\b(test\w*|reproduce|demo|example|installation)\b/i],
 ['Privacy and risk',/\b(privacy|consent|risk\w*|security|audit|retention)\b/i]
]
export function inspect(text,app){
 const lines=text.split(/\n|(?<=[.!?])\s+/).map(s=>s.trim()).filter(Boolean)
 const findings=[],missing=[]
 for(const [topic,pattern] of rules){
   const line=lines.find(s=>pattern.test(s))
   if(line)findings.push(topic+' · '+line.slice(0,240))
   else missing.push(topic)
 }
 const flags=[]
 if(!text.toLowerCase().includes(app.name.trim().toLowerCase()))flags.push('Project name not found. Confirm document ownership.')
 const other=app.network==='Mainnet'?/\b(testnet|8200)\b/i:/\b(mainnet|9200)\b/i
 if(other.test(text))flags.push('Another network is mentioned. Check which deployment the evidence supports.')
 if(/\b(guaranteed|risk.free|endorsed|approved by lightchain)\b/i.test(text))flags.push('Check endorsement or guarantee claims independently.')
 if(!/\b0x[a-fA-F0-9]{64}\b/.test(text))flags.push('No transaction hash detected.')
 if(missing.length)flags.push('No clear evidence found for '+missing.join(', ')+'.')
 return [...findings,...flags].join('\n')
}
export async function reviewDocuments(app,extract){
 const sections=['Lightchain Intelligence · Private demo report',app.name+' · '+app.network,
 'Local text checks only. Claims, deployments and ownership require independent verification. No approval granted.',
 'Application description\n'+inspect(app.description,app)]
 let read=0
 for(const file of app.files){
  try{
   const {text,method}=await extract(file)
   if(!text.trim())throw Error()
   sections.push(file.name+' · '+method+'\n'+inspect(text,app))
   read++
  }catch{sections.push(file.name+' · Manual review required. Extraction failed, exceeded review limits or found no readable text.')}
 }
 sections.splice(2,0,read+' of '+app.files.length+' files processed · '+(app.files.length-read)+' flagged for manual extraction')
 return sections.join('\n\n')
}
