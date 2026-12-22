import test from 'node:test';
import assert from 'node:assert/strict';
import {cycle,pool,lcai,simulateClaim} from '../src/data/rewards.js';
test('exact fee split and carryover',()=>{
 const p=pool(1,0,[],cycle*5);
 assert.equal(lcai(p.earned),'0.0000975');
 assert.equal(lcai(p.treasury),'0.0000025');
 assert.equal(p.available,p.earned);
 assert.equal(pool(0,null).next,null);
 assert.equal(lcai(pool(10000,0).gross),'1');
});
test('withdrawal cannot repeat until fourteen days after the last claim',()=>{
 const state={count:1,firstAt:0,history:[]};
 assert.throws(()=>simulateClaim(state,cycle-1));
 const claimed=simulateClaim(state,cycle);
 claimed.count+=2;
 assert.throws(()=>simulateClaim(claimed,2*cycle-1));
 const next=simulateClaim(claimed,2*cycle);
 assert.equal(lcai(next.history[1].amount),'0.000195');
 assert.equal(pool(3,0,next.history,3*cycle).balance,'0');
});
