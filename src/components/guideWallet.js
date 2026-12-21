async function access(body) {
  const response = await fetch('/api/lightchain/access',{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)
  });
  const data = await response.json();
  if (!response.ok) throw Error(data.error || 'Sign-in failed.');
  return data;
}

const projectId = import.meta.env.VITE_REOWN_PROJECT_ID || import.meta.env.VITE_WALLETCONNECT_PROJECT_ID;
export const pairingEnabled = Boolean(projectId);
export async function connectGuide(pair=false, payments=false) {
  let wallet = window.ethereum;
  if (pair) {
    const {EthereumProvider} = await import('@walletconnect/ethereum-provider');
    wallet = await EthereumProvider.init({
      projectId,showQrModal:true,chains:[9200],methods:payments?['personal_sign','eth_sendTransaction']:['personal_sign'],
      optionalMethods:['eth_accounts','eth_chainId'],events:['accountsChanged','chainChanged'],
      rpcMap:{9200:'https://rpc.mainnet.lightchain.ai'},
      metadata:{name:'Light of Hope Guide',description:'Lightchain wallet connection',url:location.origin,icons:[]}
    });
    if (!wallet.session) await wallet.connect();
  }
  if (!wallet?.request) throw Error('Open the Guide in a wallet browser or enable a browser wallet extension.');
  const [address] = await wallet.request({method:'eth_requestAccounts'});
  if (!/^0x[0-9a-f]{40}$/i.test(address)) throw Error('No wallet selected.');
  return {wallet,address,pair};
}
export async function signIn({wallet,address}) {
  if (Number(await wallet.request({method:'eth_chainId'}))!==9200)
    throw Error('Select Lightchain Mainnet (9200) in your wallet and reconnect.');
  const {challenge,message} = await access({address});
  const hex = '0x'+Array.from(new TextEncoder().encode(message),b=>b.toString(16).padStart(2,'0')).join('');
  const signature = await wallet.request({method:'personal_sign',params:[hex,address]});
  const {token} = await access({challenge,signature});
  return {address,token};
}

import {replyMessage} from '../data/questions';
export async function signedReply({wallet,address},project,id,answer) {
  const text=answer.trim(),issued=Date.now();
  const bytes=new TextEncoder().encode(replyMessage(location.origin,project,id,text,issued));
  const hex='0x'+Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
  const signature=await wallet.request({method:'personal_sign',params:[hex,address]});
  return {action:'reply',project,id,text,issued,signature};
}
