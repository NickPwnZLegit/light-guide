import React from 'react';
import { ArrowUpRight, Layers3 } from 'lucide-react';

export default function ProjectCard({ project, networkName, onOpen }) {
  return <button className="project-card" onClick={onOpen}>
    <div className="card-topline"><span className="eyebrow">{networkName}</span><span className="status">{project.status}</span></div>
    <div className="project-icon"><Layers3 size={21}/></div>
    <h3>{project.name}</h3><p>{project.summary}</p>
    <div className="card-bottom"><span>Explore project guide</span><ArrowUpRight size={17}/></div>
  </button>;
}