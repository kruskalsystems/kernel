import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import init,{LightClient} from '../tenzro/tenzro_light_wasm.js';
import {replay} from '../replay.mjs';
import {commitment,reference,terms} from '../edge.mjs';
const read=p=>readFileSync(new URL(p,import.meta.url));
await init({module_or_path:read('../tenzro/tenzro_light_wasm_bg.wasm')});
const f=JSON.parse(read('./recording.json'));
const run=(index,options)=>replay(LightClient,f,index,options);
test('certified escrow goes from funded to released, never backwards',async()=>{
 const a=await run(0);assert.equal(a.status,'funded');
 const b=await run(1,{previous:a});assert.equal(b.status,'released');
 assert.equal(a.reference,b.reference);assert.equal(b.reference,f.reference);
 await assert.rejects(run(0,{previous:b}),/rollback/);
 await assert.rejects(run(1,{previous:{...b,fingerprint:'00'.repeat(32)}}),/conflict/);
});
test('salts and exact bytes distinguish commitments',async()=>{
 const a=Uint8Array.of(42),s=new Uint8Array(32);
 assert.notEqual(await commitment(a,s),await commitment(a,s.fill(1)));
 await assert.rejects(commitment(a,a));assert.throws(()=>terms({...f.order,extra:'ignored'}));
 assert.throws(()=>terms({...f.order,amount:1.5}));
 assert.equal(await reference(Object.fromEntries(Object.entries(f.order).reverse())),f.reference);
});
for(const [field,value] of Object.entries({payee:'12'.repeat(32),payer:'21'.repeat(32),amount:43,result:'01'.repeat(32),work:'other',app:'another',action:'buy',expires:1800000059000,principalKey:'00'.repeat(32),agentKey:'11'.repeat(32),mandate:'other'}))
 test('reject changed '+field,async()=>assert.rejects(run(1,{order:{...f.order,[field]:value}}),/Escrow|Identity/));
test('reject stale, future, unavailable and wrong committee',async()=>{
 for(const opts of [{now:()=>1800001000000},{now:()=>1700000000000},{call:async()=>{throw Error('offline')}},{anchor:{...f.anchor,committeeRoot:'01'.repeat(32)}}])await assert.rejects(run(0,opts));
});
for(const pos of [0,1,2,3,4,5])test('reject altered checkpoint or state proof '+pos,async()=>{
 const bad=structuredClone(f),reply=bad.snapshots[1][pos].result;
 if(pos===0)reply.certificate='0x00';else reply.value='deadbeef';
 await assert.rejects(replay(LightClient,bad,1));
});
