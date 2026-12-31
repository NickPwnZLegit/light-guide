import ReviewPractice from './components/ReviewPractice'
import PublicChat from './components/PublicChat'
import Arena from './components/Arena'
import Forge,{ForgePreview} from './components/Forge'
import Navigation,{Admin,Shortcuts} from './components/Navigation';
import Finance from './components/Finance';
import LightVault from './components/LightVault';
import {useWallet} from './components/WalletContext';
import Journey from './components/Journey';
import GuideDemo from './components/GuideDemo';
import React, { useEffect, useState } from 'react';
import { Network, ArrowUpRight } from 'lucide-react';
import { categories } from './data/categories';
import { networks } from './data/networks';
import { projects } from './data/projects';
import Explore from './components/Explore';
import ProjectDetail from './components/ProjectDetail';
import Intelligence from './components/Intelligence';
import './styles/intelligence.css';
import Hub from './components/Hub';
import Learning from './components/Learning';
import './styles/v6.css';
import AskGuide,{HomeChats} from './components/AskGuide';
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
        <button type="button" className="home-dex-action" onClick={onOpenScanner}>Open full DEX Scanner <ArrowUpRight size={15}/></button>
      </div>
    </section>
  </>;
}

export default function App() {
  const {connection}=useWallet();
  const [path,setPath]=useState(location.hash.slice(1));
  const [target,id]=path.split('/')
  const selectedProject=target==='project'?projects.find(p=>p.id===id):null
  const publicId=target==='passport'?id:null
  const activePage=target==='project'&&!selectedProject?'explore':['explore','categories','category'].includes(target)?'explore':
    ({'review-demo':'review-demo','ask-guide':'guide',guide:'guide',chatbot:'chatbot','chatbot-answers':'chatbot-answers',answers:'answers','dev-answers':'dev-answers',arena:'arena',forge:'forge',admin:'admin',lightvault:'lightvault',finance:'finance',learning:'learning',academy:'academy',activity:'activity',studio:'studio',journey:'journey',passport:'journey',demo:'demo','dex-scanner':'scanner','submit-project':'submit','review-queue':'review'})[target] || 'home'
  const networkById = id => networks.find(n => n.id === id)
  const [directory,setDirectory]=useState({query:'',category:'',order:'hub'})
  const openProject = project => { location.hash = 'project/'+project.id; };
  const goHome = () => { location.hash='home';window.scrollTo(0,0) }
  useEffect(() => {
    function navigate(){
      const nextPath=location.hash.slice(1)
      const [target,id]=nextPath.split('/')
      if(target==='project'&&!projects.some(p=>p.id===id)){
        location.replace('#explore')
        return
      }
      setPath(nextPath)
      if(target==='category'||target==='categories'){
        setDirectory({query:'',category:target==='category'&&categories.some(c=>c.id===id)?id:'',order:'hub'})
      }
      requestAnimationFrame(()=>requestAnimationFrame(()=>{
        const section = ['categories','networks','about'].includes(target)?null:document.getElementById(target);
        if(section) section.scrollIntoView(); else window.scrollTo(0,0);
      }));
    }
    navigate();
    window.addEventListener('hashchange',navigate);
    return ()=>window.removeEventListener('hashchange',navigate);
  },[]);

  return <div className="app-shell">
    <Navigation path={path} project={selectedProject} onOpen={openProject} goHome={goHome}/>
    {activePage==='review-demo'?<ReviewPractice/>:['guide','chatbot','answers','chatbot-answers','dev-answers'].includes(activePage)?<main key={activePage} className="page-wrap standalone-page">
      {['guide','chatbot'].includes(activePage)&&<AskGuide sponsor={activePage==='chatbot'} onOpen={openProject}/>}
      <PublicChat devs={activePage==='dev-answers'} paid={activePage.startsWith('chatbot')} latest={!activePage.endsWith('answers')}/>
    </main>:activePage==='arena'?<Arena key={path} source={path.split('/')[1]}/>:activePage==='forge'?<Forge key={path+connection?.address} selectedToken={path.split('/')[1]}/>:activePage==='lightvault'?<LightVault/>:activePage==='finance'?<main className="page-wrap"><Finance key={path+connection?.address} view={path.split('/')[1]}/></main>:activePage==='admin'?<main className="page-wrap"><Admin/></main>:activePage==='learning'?<main className="page-wrap"><Learning/></main>:['academy','activity','studio'].includes(activePage)?<main className="page-wrap"><Hub key={path} page={activePage}/></main>:activePage === 'journey' ? <Journey key={location.hash} publicId={publicId} onOpen={openProject}/> : activePage === 'demo' ? <GuideDemo onOpen={openProject}/> : activePage === 'scanner' ? <main className="page-wrap standalone-page"><DexScanner/></main> : activePage === 'submit' ? <main className="page-wrap standalone-page"><ProjectSubmission categories={categories}/></main> : activePage === 'review' ? <main className="page-wrap standalone-page"><ReviewerPortal/></main> : selectedProject ? <main className="page-wrap"><ProjectDetail key={path} section={path.split('/')[2]} project={selectedProject} network={networkById(selectedProject.networkId)} categories={categories} onBack={()=>location.hash="explore"}/>{(!path.split("/")[2] || path.split("/")[2]==="overview" || path.split("/")[2]==="intelligence")&&<AskGuide key={selectedProject.id} project={selectedProject} onOpen={openProject}/>}</main> :
    activePage==='explore'? <Explore filters={directory} setFilters={setDirectory}/> :
    !['networks','about','learn'].includes(target) ?
    <main className="page-wrap compact-home">
      <Intelligence home/>
      <HomeChats onOpen={openProject}/>
      <ForgePreview/>
      <Shortcuts key={connection?.address}/>
      <Hub page="home"/>
      <section className="recent-guide" aria-label="Latest public answers">
        <h2>Latest Q&amp;A</h2>
        <a className="latest-link" href="#dev-answers"><span>Ask the Devs</span><strong>All project questions and replies</strong><span>→</span></a><PublicChat compact latest/><PublicChat compact latest paid/>
      </section>
      <LightchainDexPreview onOpenScanner={()=>{location.hash='dex-scanner'}}/>
    </main> : target==='about'?<main>
      <section className="guide-band" id="about"><div className="page-wrap guide-inner"><div className="guide-icon">✦</div><div><span className="eyebrow">INFORMATION WITH CONTEXT</span><h2>Explore with <em>clarity.</em></h2><p>Light Guide is an independent informational directory built around public project information. A listing is not an endorsement or verification of every project claim.</p></div><aside className="guide-note"><b>Public information only</b><span>No member accounts, private records, wallet credentials, or connections to production community databases.</span></aside></div></section>
    </main> : <main>
      <div className="page-wrap"><Intelligence onOpen={openProject}/></div>
      <section className="page-wrap section network-directory" id="networks"><div className="section-heading"><div><span className="eyebrow">NETWORK DIRECTORY</span><h2>Explore networks</h2></div><p>Hub listings and developer test entries.</p></div><div className="network-grid">{networks.map(n=><article className={n.featured?'network-card featured':'network-card'} key={n.id}><div className="network-card-head"><span className="network-symbol"><Network size={21}/></span>{n.featured&&<span className="flagship">PRIMARY ECOSYSTEM</span>}</div><h3>{n.name}</h3><p>{n.description}</p><span className="network-status">{n.status}</span></article>)}</div></section>
    </main>}
    <footer className="footer"><div className="page-wrap footer-inner"><a href="#review-queue">Review Queue</a><a href="#networks">Networks</a><span>Discover responsibly. Verify details with official project sources.</span></div></footer>
  </div>;
}
