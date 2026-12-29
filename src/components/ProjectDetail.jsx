import {allowsDonationPreview} from '../data/projects';
import AskDevs from './AskDevs';
import React,{useState,useEffect} from 'react';
import Hub from './Hub';
import { ArrowLeft, ExternalLink, BookOpen, Compass } from 'lucide-react';

export default function ProjectDetail({ project, section, network, categories, onBack }) {
  const [data,set]=useState(null)
  const tab=['updates','knowledge','quests','intelligence'].includes(section)?section:section==='qa'?'qa':'overview'
  useEffect(()=>{if(['knowledge','quests','updates'].includes(tab))fetch('/api/questions',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'project-public',project:project.id})}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(set).catch(()=>set({error:true}))},[tab,project])
  if (!project) return null;
  const projectCategories = categories.filter(c => project.categoryIds.includes(c.id));
  return <section className="detail-view">
    <button className="back-link" onClick={onBack}><ArrowLeft size={16}/> Back to Explore</button>
    <div className="detail-hero"><span className="eyebrow">{network?.name || 'Network project'}</span><h1>{project.name}</h1><p className="lead">{project.summary}</p><span className="status">{project.status}</span></div>
    <nav className="tabs8">{project.id==='filament'&&<a href="#forge">Filament Forge · Tokens & creator Q&A</a>}{['overview','updates','qa','intelligence','knowledge','quests'].map(t=><a key={t} aria-current={t===tab?'page':undefined} href={'#project/'+project.id+'/'+t}>{t==='qa'?'Ask the Devs':t==='intelligence'?'Ask AI':t}</a>)}{allowsDonationPreview(project.id)&&<a href={'#finance/give/'+project.id}>Support project</a>}</nav>
    {tab==='updates'&&<Hub page="project" project={project.id}/>}
    {['updates','knowledge','quests'].includes(tab)&&<section className="lg6">{!data?'Loading…':data.error?'Unable to load project records.':data[tab].length?data[tab].map((r,i)=><article key={i}><h3>{r.title}</h3><p>{r.text}</p>{tab==='quests'&&<a href="#journey">Open quests</a>}</article>):'No '+tab+' published yet.'}</section>}
    {tab==='qa'&&<AskDevs key={project.id} project={project.id}/>}
    {tab==='overview'&&<><Hub page="project" project={project.id}/><div className="detail-grid">
      <article className="panel main-panel">
        <h2>About this project</h2><p>{project.description}</p>
        <h2><BookOpen size={19}/> What is available</h2><ul>{project.available.map(x => <li key={x}>{x}</li>)}</ul>
        <h2><Compass size={19}/> Development direction</h2><ul>{project.planned.map(x => <li key={x}>{x}</li>)}</ul>
        <h2>Explore categories</h2><div className="chips">{projectCategories.map(c => <span className="chip" key={c.id}>{c.name}</span>)}</div>
      </article>
      <aside className="panel link-panel"><h3>Continue exploring</h3><a className="secondary-link" href={'#arena/'+project.id}>Build in App Arena →</a>{project.id==="lightvault"&&<a className="primary-link" href="#lightvault">Open LightVault in Light Guide</a>}<a className="secondary-link" href={'#project/'+project.id+'/intelligence'}>Ask the AI Guide →</a><p>{project.website ? 'Visit the project for the latest information.' : 'This preview entry has no external project link.'}</p>
        {project.website && <a className="primary-link" href={project.website} target="_blank" rel="noreferrer">{project.websiteLabel || 'Visit project'} <ExternalLink size={16}/></a>}
        {project.documentation && <a className="secondary-link" href={project.documentation} target="_blank" rel="noreferrer">Official documentation <ExternalLink size={15}/></a>}
        <a className="secondary-link" href={'#project/'+project.id+'/qa'}>Ask the Devs →</a>
        <p className="fineprint">Project descriptions are informational. Check the official destination for current details. Development plans are not guarantees of delivery.</p>
      </aside>
    </div></>}
  </section>;
}


