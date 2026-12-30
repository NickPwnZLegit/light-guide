import React from 'react'

export default function SourceCheck({records=[],replies=[]}){
 const sources=[
   ...records.map((r,i)=>(r.reference||r.id==="forge:guide"&&r.sourceUrl==="https://filament.exchange/forge/guide")&&{label:r.sourceLabel,title:r.name,body:r.summary,url:r.sourceUrl,date:r.reviewedAt,n:i+1}),
   ...replies.map((r,i)=>r.role==='website'&&r.source&&{label:'Project website · unverified claim',title:r.name,body:r.excerpt,url:r.source,date:r.date.slice(0,10),n:records.length+i+1})
 ].filter(Boolean)
 if(!sources.length)return <small>No matching passage from the indexed docs or project websites. Check the Guide sources below.</small>
 return <div style={{overflowWrap:'anywhere'}}>{sources.map(s=><details className="guide-sources" key={s.n}>
   <summary>[{s.n}] {s.label} · {s.title}</summary>
   <small>{s.date} · {s.label.startsWith('Project')?'Page excerpt':'Reviewed summary'}</small>
   <p>{s.body}</p>
   <a href={s.url} target="_blank" rel="noopener noreferrer">Check {new URL(s.url).hostname} ↗</a>
 </details>)}</div>
}
