import {isCurveQuestion,forgeReference} from './forgeKnowledge.js'

// Check reference numbers, not factual entailment. Never show uncited model prose as evidence.
export function checkedAnswer(question,raw,records,replies){
 const answer=raw.trim()
 const refs=[...answer.matchAll(/\[(\d+)\]/g)]
 const valid=refs.length>0 && refs.every(([,n])=>Number(n)>0&&Number(n)<=records.length+replies.length)
 if(valid&&!/^unknown from/i.test(answer))return {answer,fallback:false}
 if(isCurveQuestion(question)&&records[0]?.id==='forge:guide'){
   return {answer:'Guide summary · The model did not provide a usable cited answer.\n\n'+
     forgeReference(question).summary.split('\n\n').map(s=>s+' [1]').join('\n\n'),fallback:true}
 }
 return {answer:'Unknown from these sources. Check the directory records below.',fallback:true}
}
