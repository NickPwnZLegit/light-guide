import React,{useState,useEffect} from 'react';
import {useWallet} from './WalletContext';
import {call} from './Journey';
import {projects} from '../data/projects';
import {contributionTypes} from '../data/learning';
import {network,snapshot} from '../data/evidence';
const name=id=>projects.find(p=>p.id===id)?.name||id;
const ProjectSelect=({value,onChange})=><select aria-label="Project" value={value} onChange={e=>onChange(e.target.value)}><option value="">Select a project</option>{projects.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select>;
export default function Learning(){
 const {session,freeSession,connection,openWallet}=useWallet(), token=session?.token||freeSession?.token;
 return <Centre key={token||'guest'} {...{token,connection,openWallet,staff:!!session}}/>;
}
function Centre({token,connection,openWallet,staff}){
 const [tab,setTab]=useState(()=>{if(staff&&location.hash==='#learning/review')return 'review';try{return sessionStorage.getItem('guide-feedback')?'contribute':'overview'}catch{return 'overview'}}),[metrics,setMetrics]=useState(null),[items,setItems]=useState([]),[me,setMe]=useState(null);
 const [project,pick]=useState(()=>{try{const v=JSON.parse(sessionStorage.getItem('guide-feedback')||'{}');sessionStorage.removeItem('guide-feedback');return projects.some(p=>p.id===v.project)?v.project:''}catch{return ''}});
 const [kind,setKind]=useState('correction'),[busy,setBusy]=useState(false),[notice,tell]=useState(''),[error,fail]=useState('');
 const [compare,setCompare]=useState(['light-of-hope-social','pwnz']);
 const [check,setCheck]=useState(null);
 const refresh=async()=>{
  try{
   const m=await call('v7-metrics');setMetrics(m);
   if(token)setMe(await call('v5-me',{},token));
   if(staff)setItems((await call('v7-review-list',{},token)).items);
  }catch(e){fail(e.message)}
 };
 useEffect(()=>{refresh()},[]);
 const run=async(action,body)=>{
  setBusy(true);fail('');tell('');
  try{const d=await call(action,body,token);if(action==='v7-submit'){setMe(d);tell('Submitted privately for review.');}else{tell('Review saved.');await refresh()}return true}
  catch(e){fail(e.message)}finally{setBusy(false)}
 };
 const gate=!token&&(connection?<a href="#journey">Verify your wallet →</a>:<button onClick={()=>openWallet()}>Connect wallet</button>);
 return <section className="lg6 lg7">
 <small>LIGHTCHAIN INTELLIGENCE</small><h1>Knowledge Centre</h1><p>Explore how the ecosystem is growing. Help improve the Guide with verified public sources and track your contributions.</p>
 <nav>{[['overview','Knowledge growth'],['compare','Compare projects'],['contribute','Improve an answer'],...(staff?[['review','Review desk'],['evaluate','Evaluate retrieval']]:[])].map(([id,label])=><button key={id} aria-pressed={tab===id} onClick={()=>{setTab(id);fail('');tell('')}}>{label}</button>)}</nav>
 {error&&<p role="alert">{error}</p>}{notice&&<p role="status">{notice}</p>}
 {tab==='overview'&&<>
 <div className="lg-grid">{[['Directory projects',projects.length],['Projects with learned knowledge',metrics?.coverage.filter(p=>p.knowledge+p.answers>0).length],['Enabled knowledge records',metrics?.coverage.reduce((n,p)=>n+p.knowledge+p.answers,0)],['Learn-enabled answers',metrics?.coverage.reduce((n,p)=>n+p.answers,0)],['Reviewed feedback',metrics?.evaluated],['Approved contributions',metrics?.approved],['Approved educational submissions',metrics?.lessons]].map(([label,value])=><article key={label}><small>{label}</small><h2>{value??'—'}</h2></article>)}</div>
 {metrics?.more&&<p>Contribution totals cover the first 100 stored passports. Knowledge counts cover the listed projects.</p>}
 <p>Counts describe Guide records and reviewed feedback. They do not measure model accuracy or independent deployment verification.</p>
 <details><summary>Project knowledge coverage</summary>{metrics?.coverage.map(p=><p key={p.project}><a href={'#project/'+p.project}>{name(p.project)}</a> {p.knowledge} knowledge records · {p.answers} answers</p>)}</details>
 <div className="lg-grid"><article><h3>Learn with Intelligence</h3><p>Choose a lesson difficulty, practice and build your Academy passport.</p><a href="#academy">Open Academy →</a></article><article><h3>Become a contributor</h3><p>Earn XP for approved information, corrections or lessons.</p><button onClick={()=>setTab('contribute')}>Submit knowledge →</button></article></div></>}
 {tab==='compare'&&<><h2>Find the right project</h2><p>Choose two or three directory projects. The comparison uses dated listings, not live deployment verification.</p>
 <div>{compare.map((id,i)=><ProjectSelect key={i} value={id} onChange={v=>setCompare(old=>old.map((x,j)=>j===i?v:x))}/>)}{compare.length<3?<button onClick={()=>setCompare([...compare,''])}>Add project</button>:<button onClick={()=>setCompare(compare.slice(0,2))}>Remove third</button>}</div>
 <div className="lg-grid">{[...new Set(compare)].map(id=>projects.find(p=>p.id===id)).filter(Boolean).map(p=><article key={p.id}><h3>{p.name}</h3><small>{p.status}</small><p>{p.summary}</p><h4>Network</h4><p>{network(p)}</p><h4>Available evidence</h4><p>{p.available?.join(' ')}</p><h4>Roadmap / limitations</h4><p>{p.planned?.join(' ')}</p><a href={'#project/'+p.id}>Answers &amp; details →</a>{p.sourceUrl&&<a href={p.sourceUrl} target="_blank" rel="noreferrer">Directory source ↗</a>}</article>)}</div>
 <p>Snapshot {snapshot}. Project-specific learned answers are accessible on each project page.</p><button onClick={()=>{const q='Compare '+[...new Set(compare)].filter(Boolean).map(name).join(' and ');try{sessionStorage.setItem('guide-prompt',q)}catch{}location.hash='ask-guide'}}>Ask Intelligence to compare →</button></>}
 {tab==='contribute'&&<><h2>Improve ecosystem knowledge</h2><p>Send only public information. Admins review and may publish a corrected answer with its source. Your wallet and private proposal are not published. XP has no monetary value.</p>{gate}
 <form onSubmit={async e=>{e.preventDefault();const form=e.currentTarget;const data=Object.fromEntries(new FormData(form));if(await run('v7-submit',{...data,project,kind}))form.reset()}}>
 <ProjectSelect value={project} onChange={pick}/><select aria-label="Contribution type" value={kind} onChange={e=>setKind(e.target.value)}>{Object.entries(contributionTypes).map(([id,t])=><option key={id} value={id}>{t.label}{t.xp?' · '+t.xp+' XP if approved':''}</option>)}</select>
 <label>Topic or question<input name="title" required maxLength={250} placeholder="What should Intelligence know?"/></label>
 <label>Proposed correction, explanation or feedback<textarea name="text" required minLength={10} maxLength={1500} placeholder="Explain the issue or share verified information."/></label>
 <label>Public evidence URL<input name="source" type="url" maxLength={500} placeholder="https://…" /></label>
 <button disabled={!token||busy||!project}>Send for review</button></form>
 {me?.submissions.filter(x=>x.learning).map(x=><article key={x.id}><small>{name(x.project)} · {x.status}</small><h3>{x.title}</h3><p>{x.text}</p></article>)}</>}
 {tab==='review'&&staff&&<><h2>Knowledge review desk</h2><p>Check the public source and revise the proposed answer. Publish only confirmed project information. Missing answers and helpful votes are reviewed feedback, without XP or publication.</p><button onClick={refresh}>Refresh queue</button>
 {!items.length&&<p>No pending reports in the scanned passports.</p>}{items.map(item=><Review key={item.id} {...{item,run,busy}}/>)}</>}
 {tab==='evaluate'&&staff&&<><h2>Evaluate retrieval</h2><p>Test the free knowledge retrieval path. Check project attribution, source dates, missing evidence and conflicting statements manually. No paid inference is called.</p>
 <form onSubmit={async e=>{e.preventDefault();setCheck(null);setBusy(true);fail('');try{const r=await fetch('/api/questions',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({action:'knowledge-evaluate',text:new FormData(e.currentTarget).get('question'),project:project||undefined})});const d=await r.json();if(!r.ok)throw Error(d.error);setCheck(d)}catch(e){fail(e.message)}finally{setBusy(false)}}}>
 <ProjectSelect value={project} onChange={pick}/><label>Test question<input name="question" required maxLength={4000}/></label><button disabled={busy}>Test citations</button></form>{check&&<article><h3>{check.unsupported?'Outside verified scope':check.records.length+' directory records'}</h3>{check.records.map(p=><p key={p.name}>{p.name} · {p.status}</p>)}{check.replies.map(r=><details key={r.id}><summary>{r.name} · {r.role} · {r.date.slice(0,10)}</summary><p>{r.excerpt}</p>{r.source&&<a href={r.source} target="_blank" rel="noreferrer">Source</a>}</details>)}<p>Compare evidence for conflicts and missing details. Submit a correction or use the project's knowledge editor.</p><button onClick={()=>setTab('contribute')}>Record feedback</button></article>}</>}
 </section>
}
function Review({item,run,busy}){
 const isPublication=!!contributionTypes[item.kind]?.xp;
 return <article><small>{name(item.project)} · {contributionTypes[item.kind]?.label} · {item.status}</small><h3>{item.title}</h3><p>{item.text}</p>{item.source&&<a href={item.source} target="_blank" rel="noreferrer">Check submitted source ↗</a>}
 {item.status==='publishing'?<button disabled={busy} onClick={()=>run('v7-review',{passport:item.passport,id:item.id,status:'accepted'})}>Retry reserved publication</button>:<form onSubmit={e=>{e.preventDefault();run('v7-review',{passport:item.passport,id:item.id,status:'accepted',...Object.fromEntries(new FormData(e.currentTarget))})}}>
 {isPublication&&<><label>Verified topic<input required name="title" defaultValue={item.title} maxLength={250}/></label><label>Verified public answer<textarea required name="text" defaultValue={item.text} maxLength={16000}/></label><label>Verified public source<input required name="source" type="url" defaultValue={item.source}/></label></>}
 <button disabled={busy}>{isPublication?'Approve & publish · '+contributionTypes[item.kind].xp+' XP':'Mark reviewed'}</button><button type="button" disabled={busy} onClick={()=>run('v7-review',{passport:item.passport,id:item.id,status:'declined'})}>Decline</button></form>}</article>
}
