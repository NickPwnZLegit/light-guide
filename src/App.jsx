import React, { useMemo, useState } from 'react';
import { Search, Network, ArrowUpRight, Menu, X, Gamepad2, Users, Heart, Wallet, Repeat2, Landmark, Sprout, GitBranch, BarChart3, Image, Rocket, BookOpen, BrainCircuit, Fingerprint, Server, Handshake, Building2 } from 'lucide-react';
import { categories } from './data/categories';
import { networks } from './data/networks';
import { projects } from './data/projects';
import ProjectCard from './components/ProjectCard';
import ProjectDetail from './components/ProjectDetail';
import AskGuide from './components/AskGuide';
import DexScanner from './components/DexScanner';
import ProjectSubmission from './components/ProjectSubmission';


export default function App() {
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState('featured');
  const [selectedProject, setSelectedProject] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [activePage, setActivePage] = useState('home');
  const networkById = id => networks.find(n => n.id === id);
  const categoryProjects = useMemo(() => {
    if (!selectedCategory) return [];
    const matches = projects.filter(p => p.categoryIds.includes(selectedCategory.id));
    if (sortBy === 'az') matches.sort((a,b) => a.name.localeCompare(b.name));
    if (sortBy === 'za') matches.sort((a,b) => b.name.localeCompare(a.name));
    if (sortBy === 'network') matches.sort((a,b) => (networkById(a.networkId)?.name || '').localeCompare(networkById(b.networkId)?.name || ''));
    return matches;
  }, [selectedCategory, sortBy]);
  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return projects.filter(p => [p.name,p.summary,p.description,...p.categoryIds].join(' ').toLowerCase().includes(q));
  }, [query]);
  const openProject = project => { setSelectedProject(project); window.scrollTo({top:0,behavior:'smooth'}); };
  const goHome = () => { setSelectedProject(null); setSelectedCategory(null); setActivePage('home'); setQuery(''); window.scrollTo({top:0,behavior:'smooth'}); };

  return <div className="app-shell">
    <header className="topbar">
      <button className="brand brand-button" onClick={goHome}><span className="brand-mark">✦</span><span>LIGHT OF HOPE <b>GUIDE</b></span></button>
      <nav className={mobileMenu ? 'nav open' : 'nav'}>
        <a href="#categories" onClick={() => {setSelectedProject(null);setSelectedCategory(null);setActivePage("home");setMobileMenu(false);}}>Categories</a>
        <a href="#networks" onClick={() => {setSelectedProject(null);setSelectedCategory(null);setActivePage("home");setMobileMenu(false);}}>Networks</a>
        <a href="#ask-guide" onClick={() => {setActivePage("home");setMobileMenu(false);}}>Ask the Guide</a>
        <a href="#dex-scanner" onClick={() => {setActivePage("scanner");setSelectedProject(null);setSelectedCategory(null);setMobileMenu(false);}}>DEX Scanner</a>
        <a href="#submit-project" onClick={() => {setActivePage("submit");setSelectedProject(null);setSelectedCategory(null);setMobileMenu(false);}}>Submit a Project</a>
        <a href="#about" onClick={() => setMobileMenu(false)}>About</a>
      </nav>
      <button className="menu-button" onClick={() => setMobileMenu(!mobileMenu)} aria-label="Toggle navigation">{mobileMenu ? <X/> : <Menu/>}</button>
    </header>
    {activePage === 'scanner' ? <main className="page-wrap standalone-page"><DexScanner/></main> : activePage === 'submit' ? <main className="page-wrap standalone-page"><ProjectSubmission categories={categories}/></main> : selectedProject ? <main className="page-wrap"><ProjectDetail project={selectedProject} network={networkById(selectedProject.networkId)} categories={categories} onBack={() => {setSelectedProject(null);setSelectedCategory(selectedCategory);}}/></main> :
    selectedCategory ? <main className="page-wrap category-page">
      <button className="back-link" onClick={() => setSelectedCategory(null)}>← All categories</button>
      <div className="category-page-heading"><span className="eyebrow">BROWSE BY INTEREST</span><h1>{selectedCategory.name}</h1><p>{selectedCategory.description}</p><span className="result-count">{categoryProjects.length} listed {categoryProjects.length === 1 ? 'project' : 'projects'}</span></div>
      <div className="category-page-toolbar"><label className="search-box"><Search size={18}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Find a project in this category..." /></label><select value={sortBy} onChange={e=>setSortBy(e.target.value)} aria-label="Sort projects"><option value="featured">Curated order</option><option value="az">Name: A to Z</option><option value="za">Name: Z to A</option><option value="network">Group by network</option></select></div>
      <div className="project-grid">{categoryProjects.filter(p => !query.trim() || [p.name,p.summary,p.description].join(' ').toLowerCase().includes(query.toLowerCase())).map(p=><ProjectCard key={p.id} project={p} networkName={networkById(p.networkId)?.name} onOpen={()=>openProject(p)}/>)}</div>
      {categoryProjects.filter(p => !query.trim() || [p.name,p.summary,p.description].join(' ').toLowerCase().includes(query.toLowerCase())).length===0 && <div className="empty-state">No projects are listed here yet. Try another category or check back as the directory grows.</div>}
    </main> :
    <main>
      <section className="page-wrap section ask-guide-top"><AskGuide/>
      <section className="discovery-strip">
        <div className="discovery-copy"><span className="eyebrow">YOUR NEXT DISCOVERY STARTS HERE</span><h1>Explore what <em>moves you.</em></h1><p>Find communities, tools, learning resources, and projects across the Lightchain ecosystem.</p></div>
        <label className="home-search"><Search size={19}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search projects, tools, or communities..." aria-label="Search the directory"/></label>
      </section>
      </section>
      <section className="discovery-strip">
        <div className="discovery-copy"><span className="eyebrow">YOUR NEXT DISCOVERY STARTS HERE</span><h1>Explore what <em>moves you.</em></h1><p>Find communities, tools, learning resources, and projects across the Lightchain ecosystem.</p></div>
        <label className="home-search"><Search size={19}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search projects, tools, or communities..." aria-label="Search the directory"/></label>
      </section>
      {query.trim() ? <section className="page-wrap section search-results"><div className="section-heading"><div><span className="eyebrow">DIRECTORY SEARCH</span><h2>Matching projects</h2></div><span className="result-count">{searchResults.length} results</span></div><div className="project-grid">{searchResults.map(p=><ProjectCard key={p.id} project={p} networkName={networkById(p.networkId)?.name} onOpen={()=>openProject(p)}/>)}</div>{!searchResults.length && <div className="empty-state">No matches yet. Try a broader search or browse a category below.</div>}</section> :
      <section className="category-band" id="categories"><div className="page-wrap section category-home"><div className="section-heading"><div><span className="eyebrow">FIND YOUR STARTING POINT</span><h2>Browse categories</h2></div><p>Choose a subject to see only<br/>the projects that belong there.</p></div>
        <div className="category-grid">{categories.map(c => <button key={c.id} className={"category-tile category-" + c.id} onClick={() => {setSelectedCategory(c);setQuery('');setSortBy('featured');window.scrollTo({top:0,behavior:'smooth'});}}>
          <span className="category-icon">{(() => { const icons = { gaming:Gamepad2, social:Users, food:Heart, wallets:Wallet, dex:Repeat2, lending:Landmark, staking:Sprout, bridges:GitBranch, derivatives:BarChart3, nft:Image, launchpads:Rocket, analytics:Search, education:BookOpen, ai:BrainCircuit, identity:Fingerprint, infrastructure:Server, impact:Handshake, communities:Building2 }; const Icon = icons[c.id] || Network; return <Icon size={21}/>; })()}</span>
          <span className="category-name">{c.name}</span><small>{projects.filter(p=>p.categoryIds.includes(c.id)).length} listed {projects.filter(p=>p.categoryIds.includes(c.id)).length===1?'project':'projects'}</small><ArrowUpRight className="category-arrow" size={17}/>
        </button>)}</div>
      </div></section>}
      <section className="page-wrap section network-directory" id="networks"><div className="section-heading"><div><span className="eyebrow">NETWORK DIRECTORY</span><h2>Explore networks</h2></div><p>Independent ecosystems and<br/>their associated projects.</p></div><div className="network-grid">{networks.map(n=><article className={n.featured?'network-card featured':'network-card'} key={n.id}><div className="network-card-head"><span className="network-symbol"><Network size={21}/></span>{n.featured&&<span className="flagship">PRIMARY ECOSYSTEM</span>}</div><h3>{n.name}</h3><p>{n.tagline}</p><span className="network-status">{n.status}</span></article>)}</div></section>
      <section className="guide-band" id="about"><div className="page-wrap guide-inner"><div className="guide-icon">✦</div><div><span className="eyebrow">INFORMATION WITH CONTEXT</span><h2>Explore with <em>clarity.</em></h2><p>Light of Hope Guide is an independent informational directory built around public project information. A listing is not an endorsement or verification of every project claim.</p></div><aside className="guide-note"><b>Public information only</b><span>No member accounts, private records, wallet credentials, or connections to production community databases.</span></aside></div></section>
    </main>}
    <footer className="footer"><div className="page-wrap footer-inner"><span>LIGHT OF HOPE GUIDE</span><span>Discover responsibly. Verify details with official project sources.</span></div></footer>
  </div>;
}