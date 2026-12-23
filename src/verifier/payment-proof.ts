// SPDX-License-Identifier: MIT OR Apache-2.0
// A deliberately narrow test-mode profile. The auditor supplies all three trust inputs.
// Do not take them from the receipt, even when its outer signature verifies.
import { canonicalJson, canonicalSha256 } from "../../common/canonical.ts";
import { verifyQuorumEvidence, type QuorumEvidence } from "../signer/quorum/policy.ts";
import { verifyReceiptOffline, type EvidenceKey, type EvidenceReceipt } from "./index.ts";

export interface PaymentExpectation {
  receipt_key: EvidenceKey;
  policy_sha256: string;
  payment: { terms_id: string; request_id: string; agent_id: string; asset: string; amount: string; recipient: string };
}

export type PaymentProofResult =
  | { valid: true; payment: PaymentExpectation["payment"]; signed: string[]; schemes: string[] }
  | { valid: false; reason: "receipt_invalid" | "not_authorised" | "payment_malformed" |
      "payment_mismatch" | "approval_binding" | "policy_mismatch" | "profile_mismatch" | "quorum_invalid" | "malformed" };

/** Verify a signed decision and the two-scheme approvals for the same six payment fields.
 * This says nothing about settlement, freshness or consumption of a grant. */
export function verifyPaymentProof(receipt: EvidenceReceipt, expected: PaymentExpectation): PaymentProofResult {
  try {
    const key = expected.receipt_key;
    if (key.algorithm !== "ml-dsa-65" || !verifyReceiptOffline(receipt, [key]).valid)
      return { valid: false, reason: "receipt_invalid" };
    const body = receipt.body;
    if (body.kind !== "payment_decision" || body.test_mode !== true ||
        body.decision !== "allow" || body.outcome !== "authorised")
      return { valid: false, reason: "not_authorised" };

    const request = body.request as Record<string, unknown> | null;
    const fields = [body.terms_id, body.request_id, body.agent_id, request?.asset, request?.recipient];
    if (!fields.every(x => typeof x === "string" && x.length > 0) ||
        typeof request?.amount !== "string" || !/^[1-9][0-9]*$/.test(request.amount))
      return { valid: false, reason: "payment_malformed" };
    const payment = {
      terms_id: body.terms_id as string, request_id: body.request_id as string, agent_id: body.agent_id as string,
      asset: request.asset as string, recipient: request.recipient as string, amount: request.amount,
    };
    const evidence = body.authority_quorum as QuorumEvidence | undefined;
    if (!evidence || evidence.data_sha256 !== canonicalSha256(payment))
      return { valid: false, reason: "approval_binding" };
    if (canonicalJson(payment) !== canonicalJson(expected.payment))
      return { valid: false, reason: "payment_mismatch" };
    const policy = evidence.policy;
    if (canonicalSha256(policy) !== expected.policy_sha256)
      return { valid: false, reason: "policy_mismatch" };
    const keys = policy.signers.map(s => s.public_key);
    if (policy.k !== 2 || policy.min_schemes !== 2 || policy.signers.length !== 4 ||
        policy.signers.filter(s => s.scheme === "ed25519").length !== 2 ||
        policy.signers.filter(s => s.scheme === "ml-dsa-65").length !== 2 ||
        new Set(keys).size !== 4 || keys.includes(key.public_key) ||
        policy.signers.some(s => {
          const raw = Buffer.from(s.public_key, "base64");
          return raw.length !== (s.scheme === "ed25519" ? 32 : 1952) || raw.toString("base64") !== s.public_key;
        }))
      return { valid: false, reason: "profile_mismatch" };
    const result = verifyQuorumEvidence(evidence, expected.policy_sha256);
    if (!result.valid || result.rejected.length) return { valid: false, reason: "quorum_invalid" };
    return { valid: true, payment, signed: result.signed, schemes: result.schemes };
  } catch {
    return { valid: false, reason: "malformed" };
  }
}
