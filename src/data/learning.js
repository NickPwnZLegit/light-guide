export const contributionTypes={
 correction:{label:'Answer correction',xp:25},
 knowledge:{label:'Verified project information',xp:50},
 outdated:{label:'Outdated knowledge',xp:50},
 lesson:{label:'Educational material',xp:100},
 exceptional:{label:'Exceptional contribution',xp:250},
 gap:{label:'Missing answer',xp:0},
 helpful:{label:'Helpful answer',xp:0}
};
export const explanations={
 intro:['Networks are separate environments. Practice on Testnet first.','Check the chain ID before signing. Test tokens stay on Testnet even when your wallet address is the same.','Compare two transaction receipts on different networks. Explain why a matching address does not establish that balances or contracts are shared.'],
 blocks:['A receipt tells you if a transaction succeeded.','Compare the transaction hash, block, receipt status and gas used. A hash by itself is not proof of success.','Explain how a reverted state change can still consume gas and why a pending hash is not a finalized receipt.'],
 wallet:['Never share your recovery phrase.','Inspect origin, network, requested permissions and message contents before signing.','Compare message signatures, spending approvals and state-changing transactions. Identify which permissions each grants.'],
 inference:['AI answers can be wrong. Check their sources.','Compare each cited statement with its project and date. Separate planned features from confirmed facts.','Evaluate an answer for missing evidence, ambiguous project identity and conflicting sources; write a corrected answer with caveats.'],
 contracts:['Smart contracts can store and change information.','Use reads to inspect state and transactions to change it. Test expected results before deploying.','Design tests for a counter including initial state, increment, repeat reads and unauthorized writes.'],
 discovery:['Look up what an app does before using it.','Compare purpose, source, deployment status and planned features.','Compare two apps for a specific user objective. Explain which claims remain unverified and what evidence would establish them.']
};
