// Test-only counterpart of the two testkit identities in edge_fixture.rs.
import { createHash } from 'node:crypto';
import { commitment, reference } from '../edge.mjs';
function pin(did,byte) {
  const hash=createHash('sha256').update('tenzro/light/identity-keys/v1');
  for(const field of [Buffer.from(did),Buffer.from('ML-DSA-65'),Buffer.alloc(1952,byte),Buffer.alloc(48,byte)]){
    const len=Buffer.alloc(4);len.writeUInt32BE(field.length);hash.update(len).update(field);
  }
  return hash.update(Buffer.of(0)).digest('hex');
}
const principal='did:tenzro:human:7f1c', agent='did:tenzro:machine:55ac';
const order={chain:13380,genesis:'03'.repeat(32),app:'dispatch',mandate:'pilot-1',work:'job-008',
  principal,principalKey:pin(principal,7),agent,agentKey:pin(agent,8),action:'classify',
  request:await commitment(Buffer.from('test shipment'),Buffer.alloc(32,1)),
  result:await commitment(Buffer.from('priority'),Buffer.alloc(32,2)),
  payer:'07'.repeat(32),payee:'09'.repeat(32),asset:'TNZO',amount:42,expires:1800000060000};
console.log(JSON.stringify({order,escrowId:'a1'.repeat(32),reference:await reference(order)}));
