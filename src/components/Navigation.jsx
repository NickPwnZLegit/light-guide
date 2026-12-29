import React,{useState,useRef,useEffect} from 'react'
import {House,Compass,BrainCircuit,GraduationCap,UserRound,Search,Bell,Menu,X,PanelLeft,Coins} from 'lucide-react'
import {WalletButton,useWallet} from './WalletContext'
import {projects} from '../data/projects'
import {courses} from '../data/academy'
import {readLocal,writeLocal} from './Finance'
import {call} from './Journey'
import AskGuide from './AskGuide'
const links=[['home','Home',House],['explore','Explore',Compass],['guide','Intelligence',BrainCircuit],['academy','Learn',GraduationCap],['journey/profile','Profile',UserRound]]
const shortcuts={guide:'Free Light Guide',chatbot:'Sponsored chatbot',answers:'Free archive','dev-answers':'Ask the Devs','chatbot-answers':'Chatbot history',arena:'App Arena',forge:'Filament Forge',lightvault:'LightVault',finance:'Light Finance','finance/give':'Donations','dex-scanner':'DEX scanner',learning:'Knowledge Centre',activity:'Community feed',journey:'Quests & badges',academy:'Academy','submit-project':'Submit project',about:'About',demo:'Demo',networks:'Networks'}
const groups=[
 ['Intelligence',['dev-answers','guide','chatbot','answers','chatbot-answers']],
 ['Community',['activity','learning','journey','academy']],
 ['Network',['lightvault','finance','finance/give','dex-scanner','forge','networks']],
 ['Build',['arena','submit-project','demo','about']]
]
export function Shortcuts(){
 const {connection}=useWallet()
 const key='pins-'+(connection?.address||'guest')
 const [pins,change]=useState(()=>readLocal(key,['lightvault','finance','activity','learning']))
 const last=readLocal('resume-'+key,null)
 const [editing,edit]=useState(false)
 const visible=Object.keys(shortcuts).filter(k=>!['guide','chatbot','academy','answers','chatbot-answers','forge'].includes(k))
 const pinned=[...new Set(pins)].filter(k=>visible.includes(k))
 const savedProject=last?.path?.match(/^(?:project|finance\/give)\/([^/]+)/)?.[1]
 const resume=last && (!savedProject||projects.some(p=>p.id===savedProject)) && !pinned.includes(last.path) && !['guide','chatbot','academy','answers','chatbot-answers','forge'].includes(last.path)
 return <section className="pins8" aria-label="Shortcuts">
   <header><h2>Shortcuts</h2>
     <button aria-expanded={editing} onClick={()=>edit(!editing)}>{editing?'Done':'Edit'}</button>
   </header>
   {editing?<div className="pin-options">{visible.map(k=><label key={k}>
     <input type="checkbox" checked={pinned.includes(k)} onChange={()=>{
       const next=pinned.includes(k)?pins.filter(x=>x!==k):[...pins,k]
       writeLocal(key,next);change(next)
     }}/>{shortcuts[k]}
   </label>)}</div>:<>
     {resume&&<a className="resume" href={'#'+last.path}>Resume {last.label} →</a>}
     <div className="pinned">{pinned.map(k=><a key={k} href={'#'+k}>{shortcuts[k]}</a>)}</div>
     {!pinned.length&&!resume&&<button onClick={()=>edit(true)}>Choose tools</button>}
   </>}
 </section>
}
function Tour(){
 const [step,set]=useState(0)
 const close=()=>{writeLocal('welcome',true);set(-1)}
 if(step<0)return null
 return <div className="tour8"><span>{['New here? Browse Explore or ask Intelligence after connecting your wallet.','Wallet verification signs a free message. Check balances from Wallet and customize your Profile.','Learn earns XP. Finance is a simulator and cannot move funds.'][step]}</span><button onClick={()=>step===2?close():set(step+1)}>{['Take a tour','Next','Finish'][step]}</button>{step<2&&<button onClick={close}>Skip</button>}</div>
}
export default function Navigation({path,project,onOpen,goHome}){
 const {connection,session,freeSession}=useWallet()
 const token=session?.token||freeSession?.token
 const [panel,set]=useState(''),[collapsed,fold]=useState(false),[query,search]=useState(''),[remote,results]=useState([]),[alerts,show]=useState([]),[lesson,study]=useState(null)
 const dialog=useRef(null),route=path.split('/')[0]
 const active=['explore','categories','networks','about','learn','project','category','activity','arena','forge','dex-scanner','finance'].includes(route)?1:['dev-answers','learning','ask-guide','guide','chatbot','answers','chatbot-answers'].includes(route)?2:route==='academy'?3:['passport','journey','lightvault'].includes(route)?4:0
 useEffect(()=>{
  set('');study(null)
  const k='resume-pins-'+(connection?.address||'guest')
  if(project||shortcuts[path]||route==='finance')writeLocal(k,{path,label:project?.name||shortcuts[path]||'Finance'})
  function help(){study(document.querySelector('.lg-courses details[open] summary')?.textContent);set('Intelligence')}
  window.addEventListener('lg-assist',help)
  return ()=>window.removeEventListener('lg-assist',help)
 },[path,connection?.address,project])
 useEffect(()=>{if(panel&&!dialog.current.open)dialog.current.showModal();if(!panel)dialog.current.close()},[panel])
 useEffect(()=>{
  if(panel!=='Notifications'||!token)return
  let current=true
  show(['Loading…'])
  Promise.all([call('v5-me',{},token),call('v5-activity',{brief:true},token)]).then(([me,d])=>{
   if(current)show([...d.feed.filter(f=>me.following.includes(f.project)||f.kind==='Answer').map(f=>({path:'project/'+f.project+'/qa/'+f.id,label:f.kind+' · '+f.text.slice(0,90)+(f.answer?' — '+f.answer.slice(0,120):''),...(f.kind==='Answer'?{}:{path:'project/'+f.project+'/updates'})})),...me.badges.map(b=>({path:'journey/profile',label:'Milestone · '+b}))])
  }).catch(()=>current&&show(['Unable to load updates.']))
  return ()=>{current=false}
 },[panel,token])
 const q=query.trim().toLowerCase()
 useEffect(()=>{
  results([])
  if(panel!=='Search'||q.length<3)return
  const controller=new AbortController()
  const timer=setTimeout(()=>fetch('/api/questions',{method:'POST',signal:controller.signal,headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'public-search',text:q})}).then(r=>r.json()).then(d=>results(d.items||[])).catch(()=>{}),400)
  return ()=>{clearTimeout(timer);controller.abort()}
 },[q,panel])
 const options=[...Object.entries(shortcuts),...projects.map(p=>['project/'+p.id,p.name,p.summary]),...courses.map(c=>['academy/'+c.id,c.title,c.lesson])].filter(r=>r.join(' ').toLowerCase().includes(q))
 return <>
 <header className="topbar top8"><button className="brand brand-button" onClick={goHome}><span className="brand-mark">✦</span><span>LIGHT <b>GUIDE</b></span></button>
 <div className="actions8"><button aria-label="Search Guide" onClick={()=>set('Search')}><Search/></button><button aria-label="Notifications" onClick={()=>set('Notifications')}><Bell/></button><a href="#finance" aria-label="Light Finance"><Coins/><span>Finance</span></a><WalletButton beforeOpen={()=>set('')}/><button aria-label="All tools" onClick={()=>set('All tools')}><Menu/></button></div></header>
 <nav className={'rail8 '+(collapsed?'mini8':'')} aria-label="Primary"><button onClick={()=>fold(!collapsed)} aria-label="Toggle sidebar" aria-expanded={!collapsed}><PanelLeft/></button>
 {links.map(([k,label,Icon],i)=><a key={k} aria-label={label} onClick={e=>{
   if(i===2&&(project||route==='academy'||route==='finance')&&matchMedia('(max-width:960px)').matches){
     e.preventDefault()
     window.dispatchEvent(new Event('lg-assist'))
   }
 }} aria-current={i===active?'page':undefined} href={'#'+k}><Icon/><span>{label}</span></a>)}</nav>
 {active!==2&&<button className="float8" aria-label="Ask Lightchain Intelligence" onClick={()=>window.dispatchEvent(new Event('lg-assist'))}><BrainCircuit/></button>}
 <dialog ref={dialog} className="dialog8" onCancel={()=>set('')} onClick={e=>{if(e.target===dialog.current||e.target.closest('a'))set('')}}>
 <div><header><h2>{panel}</h2><button aria-label="Close" onClick={()=>set('')}><X/></button></header>
 {panel==='All tools'&&<div className="links8 tools-grid">
 {groups.map(([title,items])=><section key={title}><h3>{title}</h3>{items.map(k=><a key={k} href={'#'+k}>{shortcuts[k]}</a>)}</section>)}
 {session&&<><a href="#admin">Admin console</a><a href="#studio">Developer studio</a></>}<details><summary>Quick tour</summary><Tour/></details></div>}
 {panel==='Notifications'&&<div className="links8">{!token?<a href="#journey">Verify wallet to see updates →</a>:alerts.length?alerts.map((a,i)=>typeof a==='string'?<p key={i}>{a}</p>:<a key={i} href={'#'+a.path}>{a.label}</a>):<p>No updates yet.</p>}</div>}
 {panel==='Search'&&<div className="links8"><input type="search" autoFocus value={query} placeholder="Projects, lessons, public answers…" aria-label="Search everything" maxLength={80} onChange={e=>search(e.target.value)}/>{options.map(([k,v])=><a key={k} href={'#'+k}>{v}</a>)}{remote.map((r,i)=><a key={i} href={'#project/'+r.project+'/'+r.section}>{r.name} · {r.label}</a>)}{!options.length&&!remote.length&&<p>No matches yet.</p>}</div>}
 {panel==='Intelligence'&&<AskGuide project={project} context={lesson|| (route==='finance'?'Light Finance '+(path.split('/')[1]||'services'):'')} onOpen={p=>{set('');onOpen(p)}}/>}
 </div></dialog></>
}
export function Admin(){
 const {session}=useWallet()
 return <section className="lg6"><h1>Admin console</h1>{session?<><a href="#studio">Project studio</a><a href="#learning">Knowledge and feedback</a><a href="#journey/manage">Quests and moderation</a><a href="#review-queue">Listing reviews</a></>:<a href="#ask-guide">Sign in as admin through Intelligence →</a>}</section>
}
