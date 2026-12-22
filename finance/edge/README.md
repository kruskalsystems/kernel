# Kruskal Edge

Edge checks a specific question locally. Does the escrow for this accepted job show a full release to the intended payee? It uses the [Tenzro light client](https://github.com/tenzro/tenzro-network/tree/375bad56895bf8bc4c5a46d060e58310b3ad93be/sdk/tenzro-light-wasm) in a browser or Node application. [Run the recorded browser example](https://kruskal.systems/edge/).

## Run the signed test recording

From this directory with Node 24, run `node --test test/edge.test.mjs`. No account, external RPC or secret is required. The fixtures contain public software test keys. They model two escrow states with Tenzro's Rust test kit. No transaction executed in a VM. Never import a recording’s trust anchor, time, order or identity pins into a live application.

## Use the SDK

Download the [preview archive](https://kruskal.systems/edge/kruskal-edge.tgz) and [checksum](https://kruskal.systems/edge/kruskal-edge.tgz.sha256). Compare against a separately trusted release digest. Run `npm install ./kruskal-edge.tgz`. Use a browser bundler that preserves the adjacent WebAssembly file, or supply its bytes explicitly. Node applications can use the following initialization.

```js
import {readFile} from 'node:fs/promises';
import init,{LightClient} from '@kruskal/edge/tenzro';
import {inspect,commitment,reference} from '@kruskal/edge';

await init({module_or_path:await readFile(new URL(import.meta.resolve('@kruskal/edge/tenzro.wasm')))});
// In a browser use await init() with the .wasm file next to the JS glue.

export async function checkJob(anchor, call, order, escrowId, previous) {
  return inspect({LightClient,anchor,call,order,escrowId,previous});
}
```

The [types](edge.d.mts) define all inputs. The host supplies a pinned chain ID, genesis digest, epoch, committee root and committee reply. The async transport receives a method and a JSON parameter string and returns the stringified RPC result. Apply timeouts and size limits at the transport. A remote endpoint learns the requested slots. Offline replay needs only the captured responses.

1. Authenticate the operator and agent separately. Pin their DIDs and key digests from enrollment. A machine identity does not establish delegation or prove that it controls a key.
2. Capture only an explicitly requested task. Hash exact request and result bytes with `commitment(bytes, salt)` using separate private random 32-byte salts. Never record an entire browsing session. The host must independently evaluate and accept the result.
3. Construct the exact order. The app, mandate, work ID and action identify its scope. The payer and payee are lowercase 32-byte address hex strings. Amounts are positive safe integers in TNZO base units. Expiry is Unix milliseconds. The reference binds these fields and both identity pins to the two commitments. See [the test order](tools/order.mjs).
4. Have the payer's existing signer use `await reference(order)` as the 32-byte reference on a ConsumerSignature escrow created **after acceptance**. Pin the resulting escrow ID independently. Edge cannot fund or release an escrow. An advance deposit or payment channel requires a different protocol.
5. Call `checkJob` with that ID and the original terms. Store the returned index and fingerprint atomically per network. Reject a lower index or a conflicting fingerprint at the same index. Protect this state against rollback. A higher index is a new quorum observation, not an ancestry proof between separate clients.
6. Treat `funded` as pending. Only `released` with a full matching claimed amount establishes the observed escrow status. Absence, a hold or any exception requires investigation. Never spend again just because a reply is missing. A later key rotation can block this strict check and must be reconciled using retained historical evidence.

This preview supports quorum certificates, single-payee TNZO escrows and a default maximum checkpoint age of 60 seconds with 5 seconds of future skew. The caller must trust its clock, code and pins. The local view cannot protect against a compromised host. No private key, acceptance authority, production settlement service or automatic telemetry is included. The separate Kruskal platform handles authorization and shared budgets.

## Source and licence

The Edge adapter is MIT OR Apache-2.0. The Tenzro build under `tenzro/` is Apache-2.0 with [upstream notices](tenzro/NOTICE) and [dependency terms](tenzro/THIRD_PARTY.txt). The fixture generator adapts Tenzro's test code under Apache-2.0. See [build instructions](tools/BUILD.md). Preview software, pending independent review.
