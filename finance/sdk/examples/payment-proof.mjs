// SPDX-License-Identifier: MIT OR Apache-2.0
// Public test records. In a real integration the auditor supplies the expectation.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { verifyPaymentProof, verifyReceiptOffline } from "@kruskal/evidence-sdk";
const read = name => readFileSync(new URL("./payment-proof/" + name + ".json", import.meta.url), "utf8");
const anchor = read("expected");
assert.equal(createHash("sha256").update(anchor).digest("hex"), "874686dfc601d776d915cf260159d30750ffad4b4f50443ef49a8b6371f9efbe");
const expected = JSON.parse(anchor);
for (const name of ["receipt", "substitution"]) {
  const receipt = JSON.parse(read(name));
  assert.equal(verifyReceiptOffline(receipt, [expected.receipt_key]).valid, true);
  const proof = verifyPaymentProof(receipt, expected);
  if (name === "receipt") assert.equal(proof.valid, true);
  else assert.deepEqual(proof, { valid: false, reason: "approval_binding" });
  console.log(name, "issuer signature valid,", proof.valid ? "approvals verified" : proof.reason);
}
