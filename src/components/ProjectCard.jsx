import React from 'react';
import { ArrowUpRight, Layers3, ExternalLink, Sparkles } from 'lucide-react';

export default function ProjectCard({ project, networkName, onOpen }) {
  const isTest = project.listingType === 'developer-test';
  const labels = (project.categoryIds || []).slice(0, 2);
  return <article className={isTest ? 'project-card project-card-test' : 'project-card'}>
    <button className="project-card-main" onClick={onOpen} aria-label={`Explore ${project.name} profile`}>
      <div className="project-card-glow"/>
      <div className="card-topline">
        <span className="card-network"><span className="card-network-dot"/>{networkName || 'Lightchain ecosystem'}</span>
        <span className={isTest ? 'project-status test-status' : 'project-status official-status'}>{isTest ? 'DEV TEST' : 'HUB LISTED'}</span>
      </div>
      <div className="project-card-title-row">
        <span className="project-icon"><Layers3 size={22}/></span>
        <span className="project-card-arrow"><ArrowUpRight size={18}/></span>
      </div>
      <h3>{project.name}</h3>
      <p>{project.summary}</p>
      <div className="project-card-tags">{labels.map(label=><span key={label}>{label.replaceAll('-',' ')}</span>)}</div>
    </button>
    <div className="project-card-footer">
      <button className="card-profile-link" onClick={onOpen}>View project profile <ArrowUpRight size={15}/></button>
      {project.website && <a className="card-launch-link" href={project.website} target="_blank" rel="noreferrer" onClick={e=>e.stopPropagation()} aria-label={`Open official destination for ${project.name}`}><ExternalLink size={15}/> Launch dApp</a>}
    </div>
  </article>;
}