import {BadgeProvider,Achievements} from './Badges';
import React,{createContext,useContext,useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {Wallet,X,Copy,Check,ChevronRight} from 'lucide-react';
import {connectGuide,pairingEnabled,switchMainnet,signIn} from './guideWallet';
import WalletBalances from './WalletBalances';
import DevInbox from './DevInbox';
import '../styles/wallet.css';

const Context=createContext(null);
export const useWallet=()=>useContext(Context);
const key='guide.wallet.provider';
function read(k){try{return localStorage.getItem(k)}catch{return null}}
function save(k,value){try{if(value)localStorage.setItem(k,value);else localStorage.removeItem(k)}catch{}}
const short=a=>a.slice(0,6)+'…'+a.slice(-4);
const chains={1:'Ethereum',25:'Cronos',8200:'Lightchain Testnet',9200:'Lightchain Mainnet'};

export function WalletProvider({children}) {
  const [connection,set]=useState(null),[session,setAuth]=useState(null),[freeSession,setFreeAuth]=useState(null);
  const [walletOpen,setWalletOpen]=useState(false);
  const [chain,setChain]=useState(null),[count,setCount]=useState(0);
  const [error,warn]=useState(''),[busy,working]=useState(false);
  const showBadges=useRef(false);
  const panel=useRef(null),generation=useRef(0),current=useRef(null);
  const openWallet=(focus)=>{
    showBadges.current=focus==='badges';warn('');setWalletOpen(true);panel.current.showModal();
    if(focus==='badges'){
      const section=panel.current.querySelector('.medals');
      if(section){section.open=true;section.scrollIntoView({block:'nearest'})}
    }
  };
  function reset(){
    generation.current++;current.current=null;set(null);setAuth(null);setFreeAuth(null);setCount(0);setChain(null);save(key,null);working(false);warn('');
  }
  function disconnect(){
    const old=current.current;reset();
    if(old?.pair) old.wallet.disconnect().catch(()=>{});
  }
  async function connect(pair,restore=false){
    const id=++generation.current;
    working(true);warn('');
    // A native dialog would otherwise cover the pairing QR modal.
    if(pair && !restore)panel.current.close();
    try{
      const next=await connectGuide(pair,false,restore);
      if(id!==generation.current)return;
      current.current=next;set(next);save(key,pair?'paired':'browser');
      if(!restore){try{const signed=await signIn(next,'free');if(id===generation.current)setFreeAuth(signed)}catch{if(id===generation.current)warn('Wallet connected. Verify your wallet in Journey when ready.')}}
    }catch(e){if(!restore && id===generation.current)warn(e.message||'Connection cancelled.')}
    finally{if(id===generation.current){working(false);if(pair&&!restore){setWalletOpen(true);panel.current.showModal()}}}
  }
  useEffect(()=>{
    const kind=read(key);
    if(kind==='browser'||(kind==='paired'&&pairingEnabled))connect(kind==='paired',true);
    return ()=>{generation.current++};
  },[]);
  useEffect(()=>{
    if(!connection)return;
    if(showBadges.current){const section=panel.current.querySelector('.medals');if(section)section.open=true;showBadges.current=false}
    const {wallet,address}=connection;
    const changed=accounts=>{
      if(current.current===connection && accounts?.[0]?.toLowerCase()!==address.toLowerCase())reset();
    };
    const network=id=>{if(current.current===connection)setChain(Number(id))};
    const lost=()=>{if(current.current===connection)reset()};
    const check=()=>{
      if(document.hidden)return;
      wallet.request({method:'eth_accounts'}).then(changed).catch(lost);
      wallet.request({method:'eth_chainId'}).then(network).catch(()=>{});
    };
    check();
    const events={accountsChanged:changed,chainChanged:network,disconnect:lost};
    for(const [k,fn] of Object.entries(events))wallet.on?.(k,fn);
    document.addEventListener('visibilitychange',check);
    return ()=>{
      for(const [k,fn] of Object.entries(events))wallet.removeListener?.(k,fn);
      document.removeEventListener('visibilitychange',check);
    };
  },[connection]);
  useEffect(()=>{
    if(!session)return;
    const timer=setTimeout(()=>setAuth(null),900000);
    return ()=>clearTimeout(timer);
  },[session]);
  function setSession(auth){
    if(current.current===connection && (!auth || auth.address===connection?.address))setAuth(auth);
  }
  function setFreeSession(auth){
    if(current.current===connection && (!auth || auth.address===connection?.address))setFreeAuth(auth);
  }
  async function switchChain(){
    working(true);warn('');
    try{await switchMainnet(connection.wallet);if(current.current===connection)setChain(9200)}
    catch(e){warn(e.message)}
    finally{working(false)}
  }
  return <Context.Provider value={{connection,session,setSession,freeSession,setFreeSession,openWallet,count,chain,disconnect}}>
    <BadgeProvider connection={connection} session={session} freeSession={freeSession}>
    {children}
    {createPortal(<dialog className="wallet-sheet" ref={panel} aria-label="Wallet profile" onClose={()=>setWalletOpen(false)}
      onClick={e=>{if(e.target===panel.current)panel.current.close()}}>
      <div className="sheet-body">
        <header><Wallet size={20}/> Light Guide wallet <button aria-label="Close wallet" onClick={()=>panel.current.close()}><X size={19}/></button></header>
        {connection ? <>
          <Profile key={connection.address} address={connection.address}/>
          <button onClick={()=>{panel.current.close();location.hash='journey'}}>✦ My achievement passport <ChevronRight size={16}/></button>
          <div className="chain-line"><span>{chains[chain] || (chain?'Chain '+chain:'Checking network…')}</span>
            {chain!==9200 && <button disabled={busy} onClick={switchChain}>Switch to Lightchain</button>}
          </div>
          {error && <p role="alert">{error}</p>}
          <Achievements/>
          <button onClick={()=>{panel.current.close();location.hash="lightvault"}}>Open LightVault <ChevronRight size={16}/></button>
          {walletOpen&&<WalletBalances key={connection.address} address={connection.address}/>}
          <DevInbox key={'dev'+connection.address} connection={connection} onCount={setCount}/>
          <button className="wallet-exit" onClick={disconnect}>Disconnect wallet</button>
        </> : <>
          <h2>Your Guide profile</h2>
          <p>Connect to Light Guide only. Your address is used for public network balance checks, not access to Light of Hope, EdenNetwork or PwnZ.</p>
          <button className="wallet-connect" disabled={busy} onClick={()=>connect(false)}>Connect browser wallet <ChevronRight size={17}/></button>
          {pairingEnabled && <button className="wallet-connect" disabled={busy} onClick={()=>connect(true)}>WalletConnect</button>}
          {error && <p role="alert">{error}</p>}
          <p>Each signature or transaction still requires your approval.</p>
        </>}
      </div>
    </dialog>,document.body)}
    </BadgeProvider>
  </Context.Provider>;
}
function Profile({address}){
  const localKey='guide.alias.'+address.toLowerCase();
  const [name,rename]=useState(()=>read(localKey)||'');
  const [copied,copy]=useState(false);
  return <section className="wallet-identity">
    <b style={{background:'linear-gradient(135deg,#'+address.slice(2,8)+',#423688)'}}>{(name.trim()||address.slice(2)).slice(0,2).toUpperCase()}</b>
    <label>Profile name · this device
      <input placeholder="Add a nickname" value={name} maxLength={32} onChange={e=>{rename(e.target.value);save(localKey,e.target.value)}}/>
    </label>
    <button aria-label="Copy wallet address" onClick={async()=>{try{await navigator.clipboard.writeText(address);copy(true);setTimeout(()=>copy(false),1800)}catch{copy(false)}}}>{copied?<Check size={16}/>:<Copy size={16}/>}</button>
    <code>{address}</code>
  </section>;
}
export function WalletButton({beforeOpen}){
  const {connection,openWallet,count}=useWallet();
  return <button className="site-wallet" aria-label="Open wallet" onClick={()=>{beforeOpen();openWallet()}}>
    <Wallet size={16}/>{connection?short(connection.address):'Wallet'}{count>0&&<b>{count}</b>}
  </button>;
}

