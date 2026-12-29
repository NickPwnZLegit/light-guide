import PublicChat from './components/PublicChat'
import Arena from './components/Arena'
import Forge from './components/Forge'
import Navigation,{Admin,Shortcuts} from './components/Navigation';
import Finance from './components/Finance';
import LightVault from './components/LightVault';
import {useWallet} from './components/WalletContext';
import Journey from './components/Journey';
import GuideDemo from './components/GuideDemo';
import {WalletButton} from './components/WalletContext';
import React, { useEffect, useMemo, useState } from 'react';
import { Search, Network, ArrowUpRight, Menu, X, Gamepad2, Users, Heart, Wallet, Repeat2, Landmark, Sprout, GitBranch, BarChart3, Image, Rocket, BookOpen, BrainCircuit, Fingerprint, Server, Handshake, Building2 } from 'lucide-react';
import { categories } from './data/categories';
import { networks } from './data/networks';
import { projects } from './data/projects';
import ProjectCard from './components/ProjectCard';
import ProjectDetail from './components/ProjectDetail';
import Intelligence from './components/Intelligence';
import './styles/intelligence.css';
import Hub from './components/Hub';
import Learning from './components/Learning';
import './styles/v6.css';
import AskGuide from './components/AskGuide';
import DexScanner from './components/DexScanner';
import ProjectSubmission from './components/ProjectSubmission';
import ReviewerPortal from './components/ReviewerPortal';



function LightchainDexPreview({ onOpenScanner }) {
  const [snapshot, setSnapshot] = useState(null);
  const [status, setStatus] = useState('loading');
  useEffect(() => {
    let active = true;
    fetch('/api/lightchain-pools')
      .then(async response => {
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error || 'Mainnet data is temporarily unavailable.');
        if (payload.chainId !== 9200) throw new Error('Unexpected chain identity. Data blocked.');
        if (active) { setSnapshot(payload); setStatus('ready'); }
      })
      .catch(() => { if (active) setStatus('unavailable'); });
    return () => { active = false; };
  }, []);
  return <>
    <style>{`
      .home-dex-preview{position:relative;overflow:hidden;margin:34px auto 18px;padding:24px;border:1px solid rgba(98,216,244,.35);border-radius:16px;background:radial-gradient(ellipse at 8% 0%,rgba(98,216,244,.11),transparent 48%),linear-gradient(135deg,rgba(13,28,48,.96),rgba(20,14,42,.96));box-shadow:inset 0 1px 0 rgba(255,255,255,.04),0 14px 35px rgba(0,0,0,.2)}
      .home-dex-head{display:flex;justify-content:space-between;align-items:flex-start;gap:18px}
      .home-dex-title{font:600 clamp(21px,3vw,28px) 'Space Grotesk';margin:8px 0;color:#f4f1ff}
      .home-dex-sub{margin:0;color:#aeb9d5;font-size:11px;line-height:1.7}
      .home-dex-badge{white-space:nowrap;border:1px solid rgba(117,227,177,.3);border-radius:20px;padding:6px 9px;color:#8deabb;font-size:9px;letter-spacing:.08em}
      .home-dex-metrics{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin:19px 0}
      .home-dex-metric{padding:13px;border:1px solid rgba(130,139,205,.2);border-radius:9px;background:rgba(6,12,26,.35)}
      .home-dex-metric small{display:block;color:#9da9c4;font-size:9px;letter-spacing:.08em;text-transform:uppercase}
      .home-dex-metric b{display:block;margin-top:7px;color:#f4f1ff;font:600 17px 'Space Grotesk';overflow-wrap:anywhere}
      .home-dex-foot{display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap}
      .home-dex-note{color:#aeb9d5;font-size:10px;line-height:1.6}
      .home-dex-action{display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:10px 14px;border:1px solid rgba(98,216,244,.4);border-radius:8px;background:linear-gradient(100deg,rgba(98,216,244,.15),rgba(167,139,250,.15));color:#9cecff;font-size:11px;font-weight:700;cursor:pointer}
      .home-dex-action:hover{border-color:#8deaff;box-shadow:0 0 18px rgba(98,216,244,.12)}
      @media(max-width:560px){.home-dex-preview{padding:17px;margin:24px auto 12px}.home-dex-head{flex-direction:column}.home-dex-metrics{gap:7px}.home-dex-metric{padding:10px}.home-dex-metric b{font-size:14px}.home-dex-badge{white-space:normal}}
    `}</style>
    <section className="page-wrap home-dex-preview" aria-labelledby="home-dex-title">
      <div className="home-dex-head">
        <div><span className="eyebrow">LIVE NETWORK SNAPSHOT · CHAIN 9200</span><h2 id="home-dex-title" className="home-dex-title">Lightchain Mainnet DEX</h2><p className="home-dex-sub">A compact readout from Lightchain's own V2 factory. Mainnet only, no cross-chain figures.</p></div>
        <span className="home-dex-badge">LIGHTCHAIN MAINNET</span>
      </div>
      <div className="home-dex-metrics">
        <div className="home-dex-metric"><small>Registered pools</small><b>{status === 'ready' ? snapshot.totalPools.toLocaleString() : status === 'loading' ? 'Loading…' : 'Unavailable'}</b></div>
        <div className="home-dex-metric"><small>Latest block</small><b>{status === 'ready' ? snapshot.blockNumber.toLocaleString() : '—'}</b></div>
        <div className="home-dex-metric"><small>Data source</small><b>On-chain RPC</b></div>
      </div>
      <div className="home-dex-foot">
        <span className="home-dex-note">{status === 'ready' ? (snapshot.totalPools > 0 ? snapshot.returned + ' recent pools currently readable.' : 'The factory currently reports no registered V2 pools.') : status === 'loading' ? 'Checking the Lightchain Mainnet factory…' : 'Mainnet data could not be reached. No substitute network data is shown.'}</span>
        <a className="home-dex-action" href="#forge">Discover Forge tokens</a>
        <button type="button" className="home-dex-action" onClick={onOpenScanner}>Open full DEX Scanner <ArrowUpRight size={15}/></button>
      </div>
    </section>
  </>;
}

export default function App() {
  const {connection}=useWallet();
  const [path,setPath]=useState(location.hash.slice(1));
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState('featured');
  const [selectedProject, setSelectedProject] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [activePage, setActivePage] = useState('home');
  const [publicId,setPublicId]=useState(null);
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
  const openProject = project => { location.hash = 'project/'+project.id; };
  const goHome = () => { location.hash='home'; setQuery(''); setMobileMenu(false); window.scrollTo(0,0); };
  useEffect(() => {
    function navigate(){
      setPath(location.hash.slice(1));
      const [target,id] = location.hash.slice(1).split('/');
      setMobileMenu(false);
      setSelectedProject(target==='project' ? projects.find(p=>p.id===id) : null);
      setSelectedCategory(target==='category' ? categories.find(c=>c.id===id) : null);
      setPublicId(target==='passport'?id:null);
      setActivePage(({'ask-guide':'guide',guide:'guide',chatbot:'chatbot','chatbot-answers':'chatbot-answers',answers:'answers',arena:'arena',forge:'forge',admin:'admin',lightvault:'lightvault',finance:'finance',learning:'learning',academy:'academy',activity:'activity',studio:'studio',journey:'journey',passport:'journey',demo:'demo','dex-scanner':'scanner','submit-project':'submit','review-queue':'review'})[target] || 'home');
      if(target!=='project') setQuery('');
      requestAnimationFrame(()=>requestAnimationFrame(()=>{
        const section = target==='categories'?null:document.getElementById(target);
        if(section) section.scrollIntoView(); else window.scrollTo(0,0);
      }));
    }
    navigate();
    window.addEventListener('hashchange',navigate);
    return ()=>window.removeEventListener('hashchange',navigate);
  },[]);

  return <div className="app-shell">
    <Navigation path={path} project={selectedProject} onOpen={openProject} goHome={goHome}/>
    {['guide','chatbot','answers','chatbot-answers'].includes(activePage)?<main key={activePage} className="page-wrap standalone-page">
      {['guide','chatbot'].includes(activePage)&&<AskGuide sponsor={activePage==='chatbot'} onOpen={openProject}/>}
      <PublicChat paid={activePage.startsWith('chatbot')} latest={!activePage.endsWith('answers')}/>
    </main>:activePage==='arena'?<Arena key={path} source={path.split('/')[1]}/>:activePage==='forge'?<Forge key={connection?.address} selectedToken={path.split('/')[1]}/>:activePage==='lightvault'?<LightVault/>:activePage==='finance'?<main className="page-wrap"><Finance key={path+connection?.address} view={path.split('/')[1]}/></main>:activePage==='admin'?<main className="page-wrap"><Admin/></main>:activePage==='learning'?<main className="page-wrap"><Learning/></main>:['academy','activity','studio'].includes(activePage)?<main className="page-wrap"><Hub key={path} page={activePage}/></main>:activePage === 'journey' ? <Journey key={location.hash} publicId={publicId} onOpen={openProject}/> : activePage === 'demo' ? <GuideDemo onOpen={openProject}/> : activePage === 'scanner' ? <main className="page-wrap standalone-page"><DexScanner/></main> : activePage === 'submit' ? <main className="page-wrap standalone-page"><ProjectSubmission categories={categories}/></main> : activePage === 'review' ? <main className="page-wrap standalone-page"><ReviewerPortal/></main> : selectedProject ? <main className="page-wrap"><ProjectDetail key={path} section={path.split('/')[2]} project={selectedProject} network={networkById(selectedProject.networkId)} categories={categories} onBack={()=>location.hash="categories"}/>{(!path.split("/")[2] || path.split("/")[2]==="overview" || path.split("/")[2]==="intelligence")&&<AskGuide key={selectedProject.id} project={selectedProject} onOpen={openProject}/>}</main> :
    selectedCategory ? <main className="page-wrap category-page">
      <button className="back-link" onClick={() => location.hash="categories"}>← All categories</button>
      <div className="category-page-heading"><span className="eyebrow">BROWSE BY INTEREST</span><h1>{selectedCategory.name}</h1><p>{selectedCategory.description}</p><span className="result-count">{categoryProjects.length} listed {categoryProjects.length === 1 ? 'project' : 'projects'}</span></div>
      <div className="category-page-toolbar"><label className="search-box"><Search size={18}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Find a project in this category..." /></label><select value={sortBy} onChange={e=>setSortBy(e.target.value)} aria-label="Sort projects"><option value="featured">Curated order</option><option value="az">Name: A to Z</option><option value="za">Name: Z to A</option><option value="network">Group by network</option></select></div>
      <div className="project-grid">{categoryProjects.filter(p => !query.trim() || [p.name,p.summary,p.description].join(' ').toLowerCase().includes(query.toLowerCase())).map(p=><ProjectCard key={p.id} project={p} networkName={networkById(p.networkId)?.name} onOpen={()=>openProject(p)}/>)}</div>
      {categoryProjects.filter(p => !query.trim() || [p.name,p.summary,p.description].join(' ').toLowerCase().includes(query.toLowerCase())).length===0 && <div className="empty-state">No projects are listed here yet. Try another category or check back as the directory grows.</div>}
    </main> :
    !['categories','networks','about','learn'].includes(path.split('/')[0]) ?
    <main className="page-wrap compact-home">
      <Intelligence home/>
      <Shortcuts key={connection?.address}/>
      <Hub page="home"/>
      <section className="recent-guide" aria-label="Latest public answers">
        <h2>Latest Q&amp;A</h2>
        <PublicChat compact latest/><PublicChat compact latest paid/>
      </section>
      <LightchainDexPreview onOpenScanner={()=>{location.hash='dex-scanner'}}/>
    </main> :
    <main>
      <div className="page-wrap"><Intelligence onOpen={openProject}/></div>
      <div id="categories" className="page-wrap directory-query"><label className="home-search category-search"><Search size={19}/><input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search projects, tools, or communities…" aria-label="Search the directory"/></label></div>
      {query.trim() ? <section className="page-wrap section search-results"><div className="section-heading"><div><span className="eyebrow">DIRECTORY SEARCH</span><h2>Matching projects</h2></div><span className="result-count">{searchResults.length} results</span></div><div className="project-grid">{searchResults.map(p=><ProjectCard key={p.id} project={p} networkName={networkById(p.networkId)?.name} onOpen={()=>openProject(p)}/>)}</div>{!searchResults.length && <div className="empty-state">No matches yet. Try a broader search or browse a category below.</div>}</section> :
      <section className="category-band"><div className="page-wrap section category-home"><div className="section-heading"><div><span className="eyebrow">FIND YOUR STARTING POINT</span><h2>Explore what <em>moves you.</em></h2></div></div>
        <div className="category-grid">{categories.map(c => <button key={c.id} className={"category-tile category-" + c.id} onClick={() => {location.hash="category/"+c.id;setQuery('');setSortBy('featured');window.scrollTo({top:0,behavior:'smooth'});}}>
          <span className="category-icon">{(() => { const icons = { gaming:Gamepad2, social:Users, food:Heart, wallets:Wallet, dex:Repeat2, lending:Landmark, staking:Sprout, bridges:GitBranch, derivatives:BarChart3, nft:Image, launchpads:Rocket, analytics:Search, education:BookOpen, ai:BrainCircuit, identity:Fingerprint, infrastructure:Server, impact:Handshake, communities:Building2 }; const Icon = icons[c.id] || Network; return <Icon size={21}/>; })()}</span>
          <span className="category-name">{c.name}</span><small>{projects.filter(p=>p.categoryIds.includes(c.id)).length} listed {projects.filter(p=>p.categoryIds.includes(c.id)).length===1?'project':'projects'}</small><ArrowUpRight className="category-arrow" size={17}/>
        </button>)}</div>
      </div></section>}
      <section className="page-wrap section network-directory" id="networks"><div className="section-heading"><div><span className="eyebrow">NETWORK DIRECTORY</span><h2>Explore networks</h2></div><p>Hub listings and developer test entries.</p></div><div className="network-grid">{networks.map(n=><article className={n.featured?'network-card featured':'network-card'} key={n.id}><div className="network-card-head"><span className="network-symbol"><Network size={21}/></span>{n.featured&&<span className="flagship">PRIMARY ECOSYSTEM</span>}</div><h3>{n.name}</h3><p>{n.description}</p><span className="network-status">{n.status}</span></article>)}</div></section>
      <LightchainDexPreview onOpenScanner={() => {location.hash="dex-scanner";setSelectedProject(null);setSelectedCategory(null);window.scrollTo({top:0,behavior:"smooth"});}}/>
      <section className="guide-band" id="about"><div className="page-wrap guide-inner"><div className="guide-icon">✦</div><div><span className="eyebrow">INFORMATION WITH CONTEXT</span><h2>Explore with <em>clarity.</em></h2><p>Light Guide is an independent informational directory built around public project information. A listing is not an endorsement or verification of every project claim.</p></div><aside className="guide-note"><b>Public information only</b><span>No member accounts, private records, wallet credentials, or connections to production community databases.</span></aside></div></section>
    </main>}
    <footer className="footer"><div className="page-wrap footer-inner"><a href="#review-queue">Review Queue</a><a href="#networks">Networks</a><span>Discover responsibly. Verify details with official project sources.</span></div></footer>
  </div>;
}
