import {balanceHandler} from '../../lib/lightvault.mjs';
// Keep the old response shapes for the finance snapshot and older clients.
export default function handler(req,res){
  const keys=req.body?.allAssets===true?undefined:req.body?.includeVault===true?['eth','usdc','cro','testnet']:['mainnet','ethereum','cronos'];
  return balanceHandler(req,res,keys);
}
