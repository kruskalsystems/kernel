// SPDX-License-Identifier: MIT OR Apache-2.0
// Test-only adapter. Production anchors and clocks must come from the host.
import {inspect} from './edge.mjs';
export function replay(LightClient,fixture,index,overrides={}) {
  const calls=fixture.snapshots[index];
  const call=async(method,raw)=>{
    const params=JSON.parse(raw);
    const entry=calls.find(c=>c.method===method&&Object.keys(c.params).every(k=>params[k]===c.params[k]));
    if(!entry)throw Error('Missing proof in recording');
    return JSON.stringify(entry.result);
  };
  return inspect({LightClient,call,anchor:fixture.anchor,order:fixture.order,
    escrowId:fixture.escrowId,now:()=>1800000003500,...overrides});
}
