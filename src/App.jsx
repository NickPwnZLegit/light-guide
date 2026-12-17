import React, { useMemo, useState } from 'react';
import { Search, Network, ArrowUpRight, Menu, X, Sparkles, Send, RefreshCw } from 'lucide-react';
import { categories } from './data/categories';
import { networks } from './data/networks';
import { projects } from './data/projects';
import ProjectCard from './components/ProjectCard';
import ProjectDetail from './components/ProjectDetail';
import AskGuide from './components/AskGuide';

export default function App() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [networkFilter, setNetworkFilter] = useState('all');
  const [sortBy, setSortBy] = useState('featured');
  const [selectedProject, setSelectedProject] = useState(null);
  const [mobileMenu, setMobileMenu] = useState(false);
  const filteredProjects = useMemo(() => {
    const matches = projects.filter(p => {
    const matchesCategory = category === 'all' || p.categoryIds.includes(category);
    const matchesNetwork = networkFilter === 'all' || p.networkId === networkFilter;
    const q = query.trim().toLowerCase();
    const matchesQuery = !q || [p.name, p.summary, p.description].join(' ').toLowerCase().includes(q);
    return matchesCategory && matchesNetwork && matchesQuery;
    });
    if (sortBy === 'az') matches.sort((a, b) => a.name.localeCompare(b.name));
    if (sortBy === 'za') matches.sort((a, b) => b.name.localeCompare(a.name));
    if (sortBy === 'network') matches.sort((a, b) => (networkById(a.networkId)?.name || '').localeCompare(networkById(b.networkId)?.name || ''));
    return matches;
  }, [query, category, networkFilter, sortBy]);
  const networkById = id => networks.find(n => n.id === id);
  const openProject = project => { setSelectedProject(project); window.scrollTo({top:0,behavior:'smooth'}); };

  return <div className="app-shell">
    <header className="topbar">
      <a className="brand" href="#" onClick={() => setSelectedProject(null)}><span className="brand-mark">✦</span><span>LIGHT OF HOPE <b>GUIDE</b></span></a>
      <nav className={mobileMenu ? 'nav open' : 'nav'}>
        <a href="#networks" onClick={() => setMobileMenu(false)}>Networks</a><a href="#categories" onClick={() => setMobileMenu(false)}>Categories</a><a href="#discover" onClick={() => setMobileMenu(false)}>Discover</a><a href="#ask-guide" onClick={() => setMobileMenu(false)}>Ask the Guide</a><a href="#about" onClick={() => setMobileMenu(false)}>About</a>
      </nav>
      <button className="menu-button" onClick={() => setMobileMenu(!mobileMenu)} aria-label="Toggle navigation">{mobileMenu ? <X/> : <Menu/>}</button>
    </header>
    {selectedProject ? <main className="page-wrap"><ProjectDetail project={selectedProject} network={networkById(selectedProject.networkId)} categories={categories} onBack={() => setSelectedProject(null)}/></main> :
    <main>
      <section className="hero page-wrap"><div className="hero-copy"><span className="eyebrow"><span className="live-dot"/> A GUIDE TO CONNECTED ECOSYSTEMS</span><h1>Find your place<br/><em>in the network.</em></h1><p>Discover networks, explore projects, and understand the technology and communities shaping what comes next.</p><a className="hero-cta" href="#discover">Start exploring <ArrowUpRight size={17}/></a></div>
        <div className="orbit-art" aria-hidden="true"><div className="orbit orbit-one"></div><div className="orbit orbit-two"></div><div className="orbit orbit-three"></div><div className="orbit-core">✦<small>HOPE</small></div><span className="orbit-node node-a">AI</span><span className="orbit-node node-b">WEB3</span><span className="orbit-node node-c">IDEAS</span></div>
      </section>
      <section className="page-wrap section" id="networks"><div className="section-heading"><div><span className="eyebrow">THE ECOSYSTEM</span><h2>Explore networks</h2></div><p>One hub. Different ecosystems.<br/>A clearer way to find your next step.</p></div>
        <div className="network-grid">{networks.map(n => <article className={n.featured ? 'network-card featured' : 'network-card'} key={n.id}><div className="network-card-head"><span className="network-symbol"><Network size={21}/></span>{n.featured && <span className="flagship">FLAGSHIP</span>}</div><h3>{n.name}</h3><p>{n.tagline}</p><span className="network-status">{n.status}</span>{n.projectIds.length > 0 ? <button className="text-action" onClick={() => {setNetworkFilter(n.id);document.getElementById('discover')?.scrollIntoView({behavior:'smooth'});}}>Explore projects <ArrowUpRight size={16}/></button> : <span className="pending-note">Profile awaiting authorized information</span>}</article>)}</div>
      </section>
      <section className="category-band" id="categories"><div className="page-wrap section"><div className="section-heading"><div><span className="eyebrow">FOLLOW YOUR CURIOSITY</span><h2>Explore by interest</h2></div><p>Start with what interests you.<br/>Discover where it leads.</p></div>
        <div className="category-grid">{categories.map(c => <button key={c.id} className={category === c.id ? 'category-tile active' : 'category-tile'} onClick={() => {setCategory(category === c.id ? 'all' : c.id);document.getElementById('discover')?.scrollIntoView({behavior:'smooth'});}}><span>{c.name}</span><small>{c.description}</small><ArrowUpRight size={17}/></button>)}</div>
      </div></section>
      <section className="page-wrap section" id="ask-guide"><AskGuide/></section>
      <section className="page-wrap section" id="discover"><div className="section-heading"><div><span className="eyebrow">PROJECT DIRECTORY</span><h2>Discover projects</h2></div><span className="result-count">{filteredProjects.length} projects</span></div>
        <div className="filters"><label className="search-box"><Search size={18}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search projects or topics..." /></label><select value={networkFilter} onChange={e=>setNetworkFilter(e.target.value)} aria-label="Filter by network"><option value="all">All networks</option>{networks.map(n=><option key={n.id} value={n.id}>{n.name}</option>)}</select><select value={sortBy} onChange={e=>setSortBy(e.target.value)} aria-label="Sort projects"><option value="featured">Curated order</option><option value="az">Name: A to Z</option><option value="za">Name: Z to A</option><option value="network">Group by network</option></select><button className="clear-filter" onClick={()=>{setQuery('');setCategory('all');setNetworkFilter('all');setSortBy('featured');}}>Clear filters</button></div>
        {category !== 'all' && <div className="active-filter">Category: {categories.find(c=>c.id===category)?.name} <button onClick={()=>setCategory('all')}>×</button></div>}
        <div className="project-grid">{filteredProjects.map(p=><ProjectCard key={p.id} project={p} networkName={networkById(p.networkId)?.name} onOpen={()=>openProject(p)}/>)}</div>{filteredProjects.length===0 && <div className="empty-state">No projects match those filters. Try another search.</div>}
      </section>
      <section className="guide-band" id="about"><div className="page-wrap guide-inner"><div className="guide-icon">✦</div><div><span className="eyebrow">INFORMATION WITH CONTEXT</span><h2>Explore with <em>clarity.</em></h2><p>Light of Hope Guide is an informational directory built around public project information. Network participation and publisher authorization must be confirmed before entries are presented as approved. A listing is not an endorsement or verification of every project claim.</p></div><aside className="guide-note"><b>Public information only</b><span>No member accounts, private records, wallet credentials, or connections to production community databases.</span></aside></div></section>
    </main>}
    <footer className="footer"><div className="page-wrap footer-inner"><span>LIGHT OF HOPE GUIDE</span><span>Discover responsibly. Verify details with official project sources.</span></div></footer>
  </div>;
}