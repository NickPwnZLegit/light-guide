import React,{useState} from 'react'
import {projects} from '../data/projects'

const apps=projects.filter(p=>p.website?.startsWith('https://'))
const escape=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
export default function Arena({source}){
  const [name,title]=useState('My Lightchain toolkit')
  const [description,describe]=useState('Explore my favorite Lightchain tools.')
  const [ids,select]=useState([source||apps[0]?.id])
  const [query,search]=useState('')
  const [error,warn]=useState('')
  const chosen=apps.filter(p=>ids.includes(p.id))
  const html=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escape(name)}</title>
<style>body{background:#101326;color:#eef1ff;font:16px/1.5 system-ui;margin:5%;overflow-wrap:anywhere}a{display:block;padding:14px;margin:12px 0;border:1px solid #465079;border-radius:14px;color:#83ecd6;text-decoration:none}a:hover,a:focus{background:#242e4f}small{display:block;color:#ced7ed}</style>
<h1>${escape(name)}</h1><p>${escape(description)}</p>${chosen.map(p=>`<a href="${escape(p.website)}" target="_blank" rel="noopener noreferrer">${escape(p.name)} ↗<small>${escape(p.summary)}</small></a>`).join('')}<small>Independent collection · External sites open separately.</small></html>`
  function download(){
    const link=document.createElement('a')
    link.href=URL.createObjectURL(new Blob([html],{type:'text/html'}))
    link.download='index.html'
    link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),3000)
  }
  function apply(){
    try{
      sessionStorage.setItem('arena-application',JSON.stringify({name,description}))
      location.hash='submit-project'
    }catch{warn('Browser storage unavailable. Copy your title and description manually.')}
  }
  const ready=!!(chosen.length&&name.trim()&&description.trim())
  return <main className="page-wrap standalone-page"><section className="submission-page">
    <div className="submission-heading"><span className="eyebrow">LIGHT GUIDE · BUILDER TOOLS</span><h1>App <em>Arena</em></h1><p>Build a shareable launchpad from directory apps. Download the HTML to keep your work before leaving.</p></div>
    <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,320px),1fr))',gap:24}}>
      <div className="submission-form" style={{display:'flex',flexDirection:'column'}}>
        <label>App name<input maxLength={100} value={name} onChange={e=>title(e.target.value)}/></label>
        <label>What does it do?<textarea maxLength={1500} value={description} onChange={e=>describe(e.target.value)}/></label>
        <label>Find tools · {chosen.length} selected<input type="search" placeholder="Search by app or purpose" value={query} onChange={e=>search(e.target.value)}/></label>
        <div style={{maxHeight:240,overflowY:'auto'}}>{apps.filter(p=>(p.name+' '+p.summary).toLowerCase().includes(query.toLowerCase())).map(p=><label className="submission-check" key={p.id}><input type="checkbox" checked={ids.includes(p.id)} onChange={e=>select(e.target.checked?[...ids,p.id]:ids.filter(id=>id!==p.id))}/>{p.name}</label>)}</div>
      </div>
      <div><span className="eyebrow">LIVE PREVIEW</span>
        <iframe title="Launchpad preview" sandbox="allow-popups allow-popups-to-escape-sandbox" style={{width:'100%',height:350,border:'1px solid #465079',borderRadius:18}} srcDoc={html}/>
        <div className="guide-choice"><button disabled={!ready} onClick={download}>Download HTML</button><button disabled={!ready} onClick={apply}>Prepare application →</button></div>
        <p>Only the name and description carry over. A launchpad alone doesn’t qualify. Reviewers need a Lightchain contract and transaction. Nothing is submitted automatically.</p>
        {error&&<p role="alert">{error}</p>}
      </div>
    </div>
  </section></main>
}
