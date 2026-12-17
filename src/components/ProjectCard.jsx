import React from 'react';
import { ArrowUpRight, ExternalLink, Gamepad2, Users, Heart, Wallet, Repeat2, Landmark, Sprout, GitBranch, BarChart3, Image, Rocket, BookOpen, BrainCircuit, Fingerprint, Server, Handshake, Building2, Layers3 } from 'lucide-react';

const categoryIcons = {gaming:Gamepad2,social:Users,food:Heart,wallets:Wallet,dex:Repeat2,lending:Landmark,staking:Sprout,bridges:GitBranch,derivatives:BarChart3,nft:Image,launchpads:Rocket,analytics:BarChart3,education:BookOpen,ai:BrainCircuit,identity:Fingerprint,infrastructure:Server,impact:Handshake,communities:Building2};

export default function ProjectCard({ project, networkName, onOpen }) {
  const isTest = project.listingType === 'developer-test';
  const labels = (project.categoryIds || []).slice(0, 3);
  const Icon = categoryIcons[project.categoryIds?.[0]] || Layers3;
  return <article className={isTest ? 'project-card project-card-test' : 'project-card'}>
    <button className="project-card-main" onClick={onOpen} aria-label={`Explore ${project.name} profile`}>
      <div className="card-topline">
        <span className="card-network"><span className="card-network-dot"/>{networkName || 'Lightchain ecosystem'}</span>
        <span className={isTest ? 'project-status test-status' : 'project-status official-status'}>{isTest ? 'NOT LIGHTCHAIN-APPROVED' : 'HUB LISTED'}</span>
      </div>
      <div className="project-card-title-row">
        <span className="project-icon"><Icon size={24}/></span>
        <span className="project-card-arrow"><ArrowUpRight size={18}/></span>
      </div>
      <h3>{project.name}</h3>
      <p>{project.summary}</p>
      <div className="project-card-tags">{isTest && <span className="loh-ecosystem-tag">LIGHT OF HOPE ECOSYSTEM</span>}{labels.map(label=><span key={label}>{label.replaceAll('-',' ')}</span>)}</div>
    </button>
    <div className="project-card-footer">
      <button className="card-profile-link" onClick={onOpen}>View project profile <ArrowUpRight size={15}/></button>
      {project.website && <a className="card-launch-link" href={project.website} target="_blank" rel="noreferrer" onClick={e=>e.stopPropagation()} aria-label={`Open official destination for ${project.name}`}><ExternalLink size={15}/> Visit project</a>}
    </div>
  </article>;
}