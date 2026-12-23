import React,{createContext,useContext,useEffect,useRef,useState} from 'react';
import {Award,Flame} from 'lucide-react';
import {signIn} from './guideWallet';
import '../styles/badges.css';

const Context=createContext(null);
export const useBadges=()=>useContext(Context);
export function BadgeProvider({connection,session,freeSession,children}){
  const [auth,setAuth]=useState(null),[data,setData]=useState(null);
  const [error,warn]=useState(''),[busy,setBusy]=useState(false);
  const active=useRef(connection);
  active.current=connection;
  const token=session?.token||freeSession?.token||(auth?.connection===connection?auth?.token:null);
  const queue=useRef(Promise.resolve());
  function sync(text,project){
    if(!token||!connection)return;
    queue.current=queue.current.then(async()=>{
      if(active.current!==connection)return;
      const response=await fetch('/api/badges',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({text,project})});
      const result=await response.json();
      if(active.current!==connection)return;
      if(response.status===403)setAuth(null);
      if(!response.ok)throw Error(result.error);
      setData(result);warn('');
    }).catch(()=>{if(active.current===connection)warn('Progress could not sync. Open your wallet to check progress.')});
  }
  useEffect(()=>{setAuth(null);setData(null);warn('');setBusy(false)},[connection]);
  useEffect(()=>{
    if(!token)return;
    const timer=setInterval(()=>{if(!document.hidden && data?.day!==undefined && data.day!==Math.floor(Date.now()/86400000))sync()},60000);
    return ()=>clearInterval(timer);
  },[token,data?.day]);
  useEffect(()=>{if(token)sync()},[token]);
  async function enable(){
    setBusy(true);warn('');
    try{
      const signed=session||await signIn(connection,true);
      if(active.current===connection)setAuth({connection,token:signed.token});
    }catch(e){if(active.current===connection)warn(e.message)}
    finally{setBusy(false)}
  }
  return <Context.Provider value={{data:token?data:null,enabled:!!token,sync,error,busy,enable}}>{children}</Context.Provider>;
}
export function BadgeStrip({badges=[]}){
  if(!badges.length)return null;
  return <span className="earned">{badges.slice(-3).map(label=><span key={label}><Award size={13}/>{label}</span>)}</span>;
}
export function Achievements(){
  const {data,enabled,enable,busy,error,sync}=useBadges();
  return <details className="medals">
    <summary><Award size={17}/> Achievements <strong>{data?data.badges.length+' earned':'Start here'}</strong></summary>
    <p>Ask five distinct questions in a UTC day. Complete seven days in a row for Weekly Streak. Free Directory questions count.</p>
    {!enabled && <>
      <p>Your wallet session syncs qualifying answered questions. The Guide stores counts and daily fingerprints, without the original text. You choose whether to share badges on public questions.</p>
      <button disabled={busy} onClick={enable}>{busy?'Connecting…':'Enable badge sync · Free'}</button>
    </>}
    {error && <p role="alert">{error} {enabled && <button onClick={()=>sync()}>Retry</button>}</p>}
    {data && <>
      <div className="badge-meters"><span>Today<b>{Math.min(5,data.today)} / 5</b></span><span>Streak<b>{data.streak} {data.streak===1?'day':'days'}</b></span><span>All time<b>{data.total}</b></span></div>
      <progress value={Math.min(5,data.today)} max="5" aria-label="Daily five"/>
      <BadgeStrip badges={data.badges}/>
      {data.badges.length>3 && <details><summary>All awards</summary>{data.badges.map(name=><p key={name}>✦ {name}</p>)}</details>}
      <h4>Category milestones · 5 / 10 / 25</h4>
      {data.tracks.map(t=><p key={t.name}>{t.name} · {t.count}<progress max={[5,10,25].find(n=>n>t.count)||25} value={Math.min(25,t.count)}/></p>)}
    </>}
    <p>Network Navigator · Compare Mainnet and Testnet<br/>Ecosystem Explorer · Visit five categories through questions<br/>Guide Scholar · Ask 50 qualifying questions</p>
  </details>;
}
export function BadgePrompt({open}){
  const {data,enabled,error}=useBadges();
  return <div className="badge-prompt" aria-live="polite"><Flame size={16}/>
    <button onClick={open}>{error?'Check badge sync':data?'Daily Five · '+Math.min(5,data.today)+'/5 · '+data.streak+'-day streak':enabled?'Syncing progress…':'Earn badges with 5 free questions a day →'}</button>
  </div>;
}

