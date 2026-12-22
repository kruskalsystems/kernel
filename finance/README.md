# finance: Kruskal's open finance layer

Open under the same terms as the rest of this repository (`MIT OR Apache-2.0`), and separate from the kernel:
the kernel is generic and imports nothing from here; this part builds on it.

| Path | What it is |
|---|---|
| `sdk/` | The evidence SDK: a typed client for the evidence routes of the Kruskal service, the offline verifier, and the trusted-view helper. Build: `npm run sdk:build` at the repository root. |
| `src/view/descriptors.ts` | Clear-signing descriptors for payments and transfers. |
| `src/gate/` | [Reference payment gate](src/gate/). Checks the sender, intent and policy before returning a request to sign, a hold or a refusal. Tests use fixtures and simulated device attestation. |
| `src/policy/` | The decoders behind them (EVM calls, ISO 20022 pain.001) and the request and plan types they read. |
| `src/chains/solana-pq-vault.ts`, `src/wallet/solana.ts` | The Solana binding in TypeScript: vault instructions and addresses, the transaction decoder and base58. The program itself is `contracts/pq-solana-vault/`. |

You can run these examples independently. Kruskal’s proprietary service manages accounts, shared spending limits, session revocation and reconciliation across connected routes. Access to that service is separate.
