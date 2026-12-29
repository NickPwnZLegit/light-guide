import React,{useEffect,useState} from 'react'
import {projects} from '../data/projects'
import {explanations} from '../data/learning';
import {courses} from '../data/academy'
import {useWallet} from './WalletContext'
import {call} from './Journey'
const name=id=>projects.find(p=>p.id===id)?.name||id
const link=id=><a key={id} href={'#project/'+id}>{name(id)} ↗</a>
function DirectoryUpdate(){
 return <article>
  <small>DIRECTORY UPDATE · <time dateTime="2026-12-29">December 29, 2026</time></small>
  <p>Light Guide removed four listings at developer Keiko’s request, as reported by the Guide maintainer. This change applies only to Light Guide.</p>
 </article>
}

export default function Hub({page,project}){
 const {session,freeSession,connection,openWallet}=useWallet()
 const token=session?.token||freeSession?.token
 return <Space key={[page,project,token].join('/')} {...{page,project,token,openWallet,connection}} staff={!!session}/>
}
function Space({page,project,token,openWallet,connection,staff}){
 const [me,setMe]=useState(),[stream,setStream]=useState(),[busy,setBusy]=useState(false)
 const [error,fail]=useState(''),[notice,tell]=useState(''),[filter,select]=useState('All')
 const [depth,setDepth]=useState(1);
 const [target,pick]=useState(project||projects[0].id)
 const studio=page==='studio',home=page==='home',academy=page==='academy',activity=page==='activity'
 useEffect(()=>{
  if(!home||!notice)return
  const timer=setTimeout(()=>tell(''),3500)
  return ()=>clearTimeout(timer)
 },[home,notice])
 const load=()=>call(studio?'v5-stats':'v5-activity',{brief:!activity},token).then(setStream).catch(e=>fail(e.message))
 useEffect(()=>{
  if(!token)return
  call('v5-me',{},token).then(setMe).catch(e=>fail(e.message))
  if(!academy&&(!studio||staff))load()
  const update=e=>{if(!academy&&(!project||project===e.detail))load()}
  window.addEventListener('guide-replied',update)
  return ()=>window.removeEventListener('guide-replied',update)
 },[])
 async function save(action,body,message){
  if(busy)return
  setBusy(true);fail('');tell('')
  try{
   const data=await call('v5-'+action,body,token)
   if(action!=='announce')setMe(data)
   if(action==='announce'||body.key==='share'||(activity&&action==='claim'))await load()
   tell(typeof message==='function'?message(data):message)
   return true
  }catch(e){fail(e.message)}finally{setBusy(false)}
 }
 const pref=(key,value)=>save('preference',{key,value,project},'Preferences saved.')
 const gate=!token?(connection?<a href="#journey">Verify wallet to continue →</a>:<button onClick={()=>openWallet()}>Connect wallet</button>):!me&&!error?<p>Opening your passport…</p>:null
 const done=id=>me?.certificates.find(c=>c.id===id)
 const next=courses.find(c=>me?.needsPractice?.includes(c.id)&&!done(c.id))||courses.find(c=>!done(c.id))
 const quest=me?.quests.find(q=>!me.completed.includes(q.id))
 const entries=stream?.feed.filter(f=>project||studio?f.project===target:filter==='Following'?me?.following.includes(f.project):filter==='All'||filter===f.kind)||[]
 const feed=(rows,empty)=><div className="lg-list">{rows.map((f,i)=>f.kind==='Answer'?<div key={f.id||i} style={{paddingBlock:16,borderTop:'1px solid #39405c'}}>
 <small>{name(f.project)} · {new Date(f.created).toLocaleDateString()}</small>
 <strong style={{display:'block',whiteSpace:'pre-wrap',marginBlock:8}}>{f.text}</strong>
 <div style={{borderLeft:'3px solid #81e5ce',paddingLeft:12}}>
 <small>{f.author} answer</small>
 <div style={{whiteSpace:'pre-wrap',marginBlock:6,color:'#e3e9ff'}}>{f.answer}</div>
 </div>
 <a style={{display:'inline-flex',padding:'6px 12px',background:'#232f49',color:'#99f4df',borderRadius:10}} href={'#project/'+f.project+'/qa/'+f.id}>{f.long?'Read full question and answer':'Open discussion'} →</a>
 </div>:<a key={i} href={f.passport?'#passport/'+f.passport:f.kind==='Quest'?'#journey':'#project/'+f.project}>
 <small>{f.kind} · {f.project&&name(f.project)+' · '}{new Date(f.created).toLocaleDateString()}</small>{f.text}</a>)}{stream&&!rows.length&&<p>{empty}</p>}</div>
 const goals=me&&me.season.map((s,i)=><article key={s.id}><small>{s.xp} XP · {i?'Monthly':'Weekly'} · UTC</small><h3>{s.title}</h3>
 <p>{i?'Pass two new courses or project quizzes.':'Check in on three different project pages.'}</p>
 <progress aria-label={s.title} max={s.target} value={Math.min(s.count,s.target)}/>
 {s.claimed?'✓ Claimed':s.count>=s.target?<button disabled={busy} onClick={()=>save('claim',{id:s.id},'XP added to your passport.')}>Claim {s.xp} XP</button>:<a href={i?'#academy':'#categories'}>{s.count} / {s.target} · Continue →</a>}</article>)
 if(home&&!token)return null
 return <section className={home?'lg6 home-passport':'lg6'}>
 {!home&&!project&&<nav><a href="#journey/profile">My passport</a><a href="#academy">Academy</a><a href="#learning">Knowledge Centre</a><a href="#activity">Community feed</a>{staff&&<a href="#studio">Developer studio</a>}</nav>}
 {error&&<p role="alert">{error} <a href="#journey">Check sign-in</a></p>}
 {notice&&<p role="status">{notice}</p>}
 {academy&&<><small>LIGHTCHAIN ACADEMY · {me?.certificates.length||0} / 6</small><h1>Learn by doing</h1><p>Try each exercise at your own pace. Pass the quiz for a Guide certificate and 75 XP. Three attempts per lesson each UTC day.</p></>}
 {activity&&<><h1>Community feed</h1><p>Catch up on announcements, developer answers and learning milestones.</p>{(filter==='All'||filter==='Update')&&<DirectoryUpdate/>}</>}
 {studio&&<h1>Developer studio</h1>}
 {project&&!me&&<p>Save {name(project)} and follow developer updates with your wallet.</p>}
 {gate}
 {academy&&<div className="lg-courses"><article><h3>Intelligence tutor</h3><p>{me?.needsPractice?.length?'Revisit '+courses.filter(c=>me.needsPractice.includes(c.id)).map(c=>c.title).join(', ')+'. Try another explanation before retrying.':me&&next?'Recommended next: '+next.title:'Choose your preferred level of explanation.'}</p><label>Explanation level <select value={depth} onChange={e=>setDepth(Number(e.target.value))}><option value={0}>Beginner</option><option value={1}>Intermediate</option><option value={2}>Advanced</option></select></label></article>{courses.map((c,i)=><details key={c.id} open={(location.hash.split('/')[1]||next?.id)===c.id||notice.startsWith(c.badge)}>
 <summary>{done(c.id)?'✓':String(i+1).padStart(2,'0')} · {c.title}</summary>
 <p>{c.lesson}</p><p>{explanations[c.id][depth]}</p><small>TRY IT</small><p>{c.exercise}</p>{c.id==='inference'?<a href="#demo">See demo →</a>:link(c.project)}
 {done(c.id)?<article className="lg-cert"><small>LIGHT GUIDE · CERTIFICATE OF COMPLETION</small><h2>{c.badge}</h2>{me.name} · {done(c.id).date} · 75 XP<p>Completed {c.title}</p><button onClick={e=>{const el=e.currentTarget.closest('article');el.classList.add('printing');window.print();el.classList.remove('printing')}}>Print / Save PDF</button></article>:<><h3>{c.prompt}</h3>{c.options.map((o,choice)=><button key={o} disabled={!me||busy} onClick={()=>save('course',{id:c.id,choice},d=>d.certificates.some(x=>x.id===c.id)?c.badge+' earned! +75 XP':'Review the lesson and try again.')}>{o}</button>)}{!me&&gate}</>}
 </details>)}</div>}
 {me&&project&&<>
 <button disabled={busy} aria-pressed={me.favorites.includes(project)} onClick={()=>pref('favorites',!me.favorites.includes(project))}>{me.favorites.includes(project)?'★ Saved':'☆ Save project'}</button>
 <button disabled={busy} aria-pressed={me.following.includes(project)} onClick={()=>pref('following',!me.following.includes(project))}>{me.following.includes(project)?'✓ Following':'Follow updates'}</button>
 <button disabled={busy} onClick={()=>save('explore',{project},d=>'Weekly check-ins · '+d.season[0].count+' distinct projects')}>Weekly check-in</button>
 {entries.length>0&&<details open><summary>Latest from {name(project)}</summary>{feed(entries.slice(0,5))}<a href={'#project/'+project+'/qa'}>All questions and answers →</a></details>}</>}
 {me&&home&&<>
 <header>
   <h2>{me.name}</h2>
   <a href="#journey/profile">Passport →</a>
 </header>
 <small>Level {me.level} · {me.xp} XP · {me.streak} day streak</small>
 <a className="next-lesson" href={next?'#academy/'+next.id:quest?'#journey':'#categories'}>
    <span>Continue · {next?.title||quest?.title||'Explore projects'}</span> →
 </a>
 <details><summary>Goals · {me.today}/5 daily questions</summary><div className="lg-grid">{goals}</div></details>
 <details><summary>Saved {me.favorites.length} · Following {me.following.length}</summary>
   {me.favorites.length+me.following.length===0?<a href="#categories">Find projects →</a>:<>
     {me.favorites.length>0&&<><h3>Saved</h3>{me.favorites.map(link)}</>}
     {me.following.length>0&&<><h3>Following</h3>{me.following.map(link)}</>}
   </>}
 </details>
 <details><summary>Recommendations</summary>
   <label><input type="checkbox" checked={me.guidance} disabled={busy} onChange={()=>pref('guidance',!me.guidance)}/> Use my passport to suggest projects</label>
   {me.guidance&&<>{me.recommended.map(link)}{me.recommended[0]&&<button onClick={()=>{
     try{sessionStorage.setItem('guide-prompt','What can I do with '+name(me.recommended[0])+'?')}catch{}
     location.hash='guide'
   }}>Prepare a question →</button>}</>}
 </details>
 <details><summary>Latest updates</summary>
   <DirectoryUpdate/>
   {feed((me.following.length?entries.filter(f=>me.following.includes(f.project)):entries).slice(0,3),'No updates yet.')}
   <a href="#activity">All activity →</a>
 </details></>}
 {me&&activity&&<>
 {stream&&<article><small>COMMUNITY GOAL · OPTED-IN PASSPORTS {stream.more&&'· FIRST 100 SCANNED'}</small><h2>{stream.community.toLocaleString()} XP</h2>
 <progress aria-label="Community XP" max={10000} value={Math.min(stream.community,10000)}/>{stream.community>=10000?'10,000 XP milestone reached!':'Together toward 10,000 XP'}</article>}
 {me.public?<label><input type="checkbox" checked={me.share} disabled={busy} onChange={e=>pref('share',e.target.checked)}/> Share all Academy certificates on my passport and feed, and count my XP toward the goal</label>:<p>Sharing is off. <a href="#journey/profile">Make your passport public</a> before opting in here.</p>}
 {['All','Following','Answer','Quest','Academy','Update','Milestone','Coming soon'].map(k=><button key={k} aria-pressed={filter===k} onClick={()=>select(k)}>{k}</button>)}
 {feed(entries,'No activity here yet. Follow projects in the directory.')}</>}
 {studio&&!staff&&<p>Verified Guide administrators only.</p>}
 {studio&&staff&&<><select aria-label="Project" value={target} onChange={e=>pick(e.target.value)}>{projects.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select>
 {stream?.stats.filter(s=>s.project===target).map(s=><p key={target}>{s.followers} followers · {s.explored} explorers · {s.answers} answers {stream.more&&'· First 100 passports scanned'}</p>)}
 <a href={'#project/'+target+'/qa'}>Answers & knowledge →</a><a href="#journey/manage">Create a project quest →</a>
 <form key={target} onSubmit={async e=>{e.preventDefault();const form=e.currentTarget;if(await save('announce',{project:target,...Object.fromEntries(new FormData(form))},'Update published.'))form.reset()}}>
 <select name="kind" aria-label="Type"><option>Update</option><option>Milestone</option><option>Coming soon</option></select>
 <textarea required name="text" aria-label="Announcement" maxLength={600} placeholder="What’s new for this project?"/><button disabled={busy}>Publish to feed</button></form>{feed(entries,'No project updates yet.')}</>}
 </section>
}
