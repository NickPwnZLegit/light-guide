import AskDevs from './AskDevs';
import React from 'react';
import { ArrowLeft, ExternalLink, BookOpen, Compass } from 'lucide-react';

export default function ProjectDetail({ project, network, categories, onBack }) {
  if (!project) return null;
  const projectCategories = categories.filter(c => project.categoryIds.includes(c.id));
  return <section className="detail-view">
    <button className="back-link" onClick={onBack}><ArrowLeft size={16}/> Back to discovery</button>
    <div className="detail-hero"><span className="eyebrow">{network?.name || 'Network project'}</span><h1>{project.name}</h1><p className="lead">{project.summary}</p><span className="status">{project.status}</span></div>
    <div className="detail-grid">
      <article className="panel main-panel">
        <h2>About this project</h2><p>{project.description}</p>
        <h2><BookOpen size={19}/> What is available</h2><ul>{project.available.map(x => <li key={x}>{x}</li>)}</ul>
        <h2><Compass size={19}/> Development direction</h2><ul>{project.planned.map(x => <li key={x}>{x}</li>)}</ul>
        <h2>Explore categories</h2><div className="chips">{projectCategories.map(c => <span className="chip" key={c.id}>{c.name}</span>)}</div>
      </article>
      <aside className="panel link-panel"><h3>Continue exploring</h3><a className="secondary-link" href="#ask-project" onClick={e=>{e.preventDefault();document.getElementById("ask-guide")?.scrollIntoView()}}>Ask the AI Guide ↓</a><p>{project.website ? 'Visit the project for the latest information.' : 'This preview entry has no external project link.'}</p>
        {project.website && <a className="primary-link" href={project.website} target="_blank" rel="noreferrer">{project.websiteLabel || 'Visit project'} <ExternalLink size={16}/></a>}
        {project.documentation && <a className="secondary-link" href={project.documentation} target="_blank" rel="noreferrer">Official documentation <ExternalLink size={15}/></a>}
        <AskDevs key={project.id} project={project.id}/>
        <p className="fineprint">Project descriptions are informational. Check the official destination for current details. Development plans are not guarantees of delivery.</p>
      </aside>
    </div>
  </section>;
}
