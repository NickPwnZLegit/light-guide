async function access(body,badges=false) {
  const response = await fetch(badges===true?'/api/badges':'/api/lightchain/access',{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(badges===true?{...body,action:"login"}:badges==="free"?{...body,action:"free-login"}:body)
  });
  const data = await response.json();
  if (!response.ok) throw Error(data.error || 'Sign-in failed.');
  return data;
}

const projectId = import.meta.env.VITE_REOWN_PROJECT_ID || import.meta.env.VITE_WALLETCONNECT_PROJECT_ID;
export const pairingEnabled = Boolean(projectId);
export async function connectGuide(pair=false, payments=false,restore=false) {
  let wallet = window.ethereum;
  if (pair) {
    const {EthereumProvider} = await import('@walletconnect/ethereum-provider');
    wallet = await EthereumProvider.init({
      projectId,showQrModal:true,chains:[9200],methods:payments?['personal_sign','eth_sendTransaction']:['personal_sign'],
      optionalMethods:['eth_accounts','eth_chainId'],events:['accountsChanged','chainChanged'],
      rpcMap:{9200:'https://rpc.mainnet.lightchain.ai'},
      metadata:{name:'Light of Hope Guide',description:'Lightchain wallet connection',url:location.origin,icons:[]}
    });
    if (!wallet.session && restore) throw Error('Pairing expired.');
    if (!wallet.session) await wallet.connect();
  }
  if (!wallet?.request) throw Error('Open the Guide in a wallet browser or enable a browser wallet extension.');
  const [address] = await wallet.request({method:restore||pair?'eth_accounts':'eth_requestAccounts'});
  if (!/^0x[0-9a-f]{40}$/i.test(address)) throw Error('No wallet selected.');
  return {wallet,address,pair};
}
export async function switchMainnet(wallet) {
  const chainId='0x23f0';
  const change=()=>wallet.request({method:'wallet_switchEthereumChain',params:[{chainId}]});
  try {
    try { await change(); }
    catch (e) {
      if (Number(e.code)!==4902) throw e;
      await wallet.request({method:'wallet_addEthereumChain',params:[{chainId,chainName:'Lightchain Mainnet',
        nativeCurrency:{name:'Lightchain',symbol:'LCAI',decimals:18},
        rpcUrls:['https://rpc.mainnet.lightchain.ai'],blockExplorerUrls:['https://mainnet.lightscan.app']}]});
      if(Number(await wallet.request({method:'eth_chainId'}))!==9200) await change();
    }
    if(Number(await wallet.request({method:'eth_chainId'}))===9200)return;
  } catch(e) {
    if(Number(e.code)===4001) throw Error('Network switch cancelled. Your wallet is still connected.');
  }
  throw Error('Select Lightchain Mainnet (9200) in your wallet. Your connection will stay open.');
}
export async function signIn({wallet,address},badges=false) {
  if (badges!=='free' && Number(await wallet.request({method:'eth_chainId'}))!==9200) await switchMainnet(wallet);
  const {challenge,message} = await access({address},badges);
  const hex = '0x'+Array.from(new TextEncoder().encode(message),b=>b.toString(16).padStart(2,'0')).join('');
  const signature = await wallet.request({method:'personal_sign',params:[hex,address]});
  const {token} = await access({challenge,signature},badges);
  return {address,token};
}

import {replyMessage} from '../data/questions';
export async function signedReply({wallet,address},project,id,answer,learn=false) {
  const text=answer.trim(),issued=Date.now();
  const bytes=new TextEncoder().encode(replyMessage(location.origin,project,id,text,issued,learn));
  const hex='0x'+Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
  const signature=await wallet.request({method:'personal_sign',params:[hex,address]});
  return {action:'reply',project,id,text,issued,signature,learn};
}

