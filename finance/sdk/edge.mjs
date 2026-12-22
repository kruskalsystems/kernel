// SPDX-License-Identifier: MIT OR Apache-2.0
// No signer, analytics, storage, clock or implicit transport.
const enc = new TextEncoder();
const hex = bytes => Array.from(bytes, b=>b.toString(16).padStart(2,'0')).join('');
const digest = value => /^[a-f0-9]{64}$/.test(value) && typeof value === 'string';
const integer = n => Number.isSafeInteger(n) && n >= 0;
function check(condition, message) { if (!condition) throw new Error(message); }
export async function commitment(bytes, salt) {
  check(bytes instanceof Uint8Array && salt instanceof Uint8Array && salt.length===32,'Provide bytes and a private 32-byte salt');
  const prefix=enc.encode('kruskal.edge.payload.v1\0');
  const data=new Uint8Array(prefix.length+32+bytes.length);
  data.set(prefix);data.set(salt,prefix.length);data.set(bytes,prefix.length+32);
  return hex(new Uint8Array(await crypto.subtle.digest('SHA-256',data)));
}

// Fixed field order, ASCII identifiers, smallest-unit integer amounts.
// The payer must obtain these terms independently of the settlement provider.
export function terms(input) {
  const keys=['chain','genesis','app','mandate','work','principal','principalKey','agent','agentKey','action','request','result','payer','payee','asset','amount','expires'];
  const t=Object.fromEntries(keys.map(k=>[k,input[k]]));
  check(Object.keys(input).length===keys.length && integer(t.chain) && t.chain>0 &&
    integer(t.expires) && integer(t.amount) && t.amount>0 && t.asset==='TNZO','Unsupported terms');
  for(const name of ['app','mandate','work','action'])
    check(typeof t[name]==='string' && /^[a-zA-Z0-9_.-]{1,96}$/.test(t[name]),'Invalid '+name);
  for(const name of ['principal','agent'])
    check(typeof t[name]==='string' && /^did:tenzro:[a-z]+:[A-Za-z0-9_-]{1,128}$/.test(t[name]),'Invalid DID');
  for(const name of ['genesis','principalKey','agentKey','request','result','payer','payee'])
    check(digest(t[name]),'Invalid '+name);
  check(t.payer!==t.payee && t.agent!==t.principal,'Distinct parties required');
  return Object.freeze(t);
}
export async function reference(input) {
  const bytes=enc.encode(JSON.stringify(['kruskal.edge.work.v1',...Object.values(terms(input))]));
  return hex(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)));
}
const address = a => Array.isArray(a) && a.length===32 && a.every(b=>integer(b)&&b<256) ? hex(a) : '';
export function escrowKey(id) {
  check(digest(id),'Expected 32-byte escrow ID');
  return hex(enc.encode('storage:'+'ff'.repeat(20)+':'+hex(enc.encode('escrow:'+id))));
}

// The host pins the verifier, committee, clock and high-water mark. No value
// supplied by a caller's event or by an RPC response selects those inputs.
export async function inspect({LightClient,call,anchor,order,escrowId,now=Date.now,
  maxAge=60000,maxAhead=5000,previous=null}) {
  const t=terms(order), slot=escrowKey(escrowId);
  const {chain,genesis,epoch,committeeRoot,committeeReply}=anchor;
  check(chain===t.chain && genesis===t.genesis && integer(epoch) && digest(committeeRoot),'Wrong trust anchor');
  check(integer(maxAge)&&integer(maxAhead),'Invalid freshness policy');
  const floor=previous && {...previous};
  const clock=()=>{const n=now(); check(integer(n),'Invalid clock'); return [BigInt(n),BigInt(maxAge),BigInt(maxAhead)];};
  const client=new LightClient(call,BigInt(chain),genesis,BigInt(epoch),committeeRoot,committeeReply);
  try {
    const raw=await client.sync(...clock());
    const cp=JSON.parse(raw);
    const fingerprint=hex(new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(raw))));
    check(integer(cp.index)&&integer(cp.timestamp_ms)&&cp.chain_id===chain,'Invalid checkpoint');
    if(floor) check(integer(floor.index)&&digest(floor.fingerprint)&&
      (cp.index>floor.index || (cp.index===floor.index&&fingerprint===floor.fingerprint)),'Checkpoint rollback or conflict');
    for(const [did,key] of [[t.principal,t.principalKey],[t.agent,t.agentKey]]) {
      const record=JSON.parse(await client.resolve_identity(did,...clock()));
      check(record && record.did===did && record.key_digest===key && record.revoked===false &&
        record.checkpoint_index===cp.index,'Identity missing, revoked or changed');
    }
    const value=await client.state_value('state',slot,...clock());
    const ref=await reference(t);
    const at=Number(clock()[0]);
    check(cp.timestamp_ms>=at-maxAge && cp.timestamp_ms<=at+maxAhead,'Stale checkpoint');
    const evidence={index:cp.index,fingerprint,at:cp.timestamp_ms,escrowId,reference:ref};
    if(value===null)return Object.freeze({...evidence,status:'absent'});
    check(typeof value==='string' && /^(?:[0-9a-f]{2})+$/.test(value),'Invalid state encoding');
    const account=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(value.match(/../g),b=>parseInt(b,16))));
    check(account.escrow_id===escrowId && account.reference===ref && account.asset_id===t.asset &&
      account.amount===t.amount && address(account.payer)===t.payer && address(account.payee)===t.payee &&
      account.expires_at===t.expires && account.release_conditions==='ConsumerSignature','Escrow does not match the accepted work');
    let status='hold';
    if(account.status==='Released' && account.claimed===t.amount)status='released';
    if(account.status==='Funded' && account.claimed===0 && at<t.expires && cp.timestamp_ms<t.expires)status='funded';
    return Object.freeze({...evidence,status});
  } finally { client.free(); }
}
