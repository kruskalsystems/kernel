# @kruskal/evidence-sdk (test mode)

[Kruskal Edge](https://kruskal.systems/edge/) verifies human and machine identity records and checks that a Tenzro escrow matches an accepted agent task. The browser replay uses signed test checkpoints. No funds move. The [open SDK](https://github.com/kruskalsystems/kernel/tree/main/finance/edge) leaves authentication, result acceptance and signing with the application. Import `commitment`, `reference` and `inspect` from `@kruskal/evidence-sdk/edge`. Supply the Tenzro light client separately or use the standalone [Edge archive](https://kruskal.systems/edge/kruskal-edge.tgz) with WebAssembly included.

This SDK is available under MIT or Apache-2.0. You can verify a receipt locally without a Kruskal account or a network call. Using the hosted API requires separate access. The SDK licence covers the client and verifier. See [what Kruskal publishes](https://kruskal.systems/developers/#open-source).

A typed TypeScript client for the Kruskal evidence routes, and the offline verifier for signed receipts, audit logs and exports. It runs on Node 22.14 or later. It has one runtime dependency, `@noble/post-quantum` (ML-DSA; not audited, passes NIST ACVP vectors, differentially tested against OpenSSL 3.5.5 on 5 December 2026). Everything is test mode: nothing moves money.

The package is not on the npm registry yet. Install the tarball the platform serves:

```sh
npm install https://platform.kruskal.systems/downloads/kruskal-evidence-sdk.tgz
```

```ts
import { KruskalEvidenceClient, verifyEvidenceExport } from "@kruskal/evidence-sdk";

const client = new KruskalEvidenceClient({ baseUrl: "https://api.example.test", apiKey: process.env.KRUSKAL_KEY! });
const log = await client.createLog({ scheme: "ed25519+ml-dsa-65" }); // explicit hybrid selection for this example
await client.issueReceipt(log.id, { decision: "allowed" });
const exported = await client.exportEvidence(log.id);
console.log(verifyEvidenceExport(exported).valid); // offline: no network, no account
```

`examples/quickstart.mjs` makes the first calls with a sandbox key and verifies the export (see the quickstart at https://platform.kruskal.systems/#/docs). `npx kruskal-verify export.json` verifies an export or bundle file with no network. `@kruskal/evidence-sdk/verifier` exports the verifier alone. `examples/verify-demo.mjs` verifies a sample bundle and a tampered copy of it with no network: `node node_modules/@kruskal/evidence-sdk/examples/verify-demo.mjs`.

- Every client method is one evidence route. A status of 400 or more throws `KruskalError` with the problem details.
- Delegation terms, approvals and revokes carry WebAuthn assertions. The SDK does not make them: a real client gets them from the browser or device.
- A valid result means the receipt signatures and the audit chain are intact. It does not mean the content is true, and a time-stamp, where present, only says a checkpoint existed by a time.
- Licence: MIT OR Apache-2.0, at your option (`LICENSE` is the Apache-2.0 text, `LICENSE-MIT` the MIT text).

Building from this repository: `npm run sdk:build` at the repository root (output in `finance/sdk/dist`). The package has not been published to a registry.

## Verify an approved payment offline

Run the installed example with Node 24.22.1 or later.

```sh
node node_modules/@kruskal/evidence-sdk/examples/payment-proof.mjs
```

Both test receipts have valid issuer signatures. The original €125.00 passes. A second receipt for €125.01 fails with `approval_binding` because it reuses the first approvals.

```ts
import { verifyPaymentProof, type PaymentExpectation, type EvidenceReceipt } from "@kruskal/evidence-sdk";

function approvedBy(receipt: EvidenceReceipt, expected: PaymentExpectation) {
  const result = verifyPaymentProof(receipt, expected);
  if (!result.valid) throw new Error(result.reason);
  return result.signed;
}
```

Supply the expectation independently of the receipt. Trusting both files from the same unverified sender defeats the check.

| Field | What the auditor supplies |
| --- | --- |
| `receipt_key` | Trusted ML-DSA-65 issuer key record, including purpose, validity interval and revocation state |
| `policy_sha256` | Lowercase SHA-256 digest of the canonical quorum policy |
| `payment` | Exact `terms_id`, `request_id`, `agent_id`, `asset`, `recipient` and positive integer `amount` string in agreed units |

This test profile registers two Ed25519 keys and two ML-DSA-65 keys. At least one of each must sign. The reader rejects unknown, duplicate or invalid votes, even if other votes suffice. A passing result establishes approval of those six fields. Check freshness, fees, network, execution and settlement separately.

The [wallet protection preview](https://kruskal.systems/wallet/#protection) checks passkey access and key reproduction locally. Its private wallet SDK handles those checks. This evidence SDK takes public records only. Never pass it a recovery code, PRF output or signing secret.
