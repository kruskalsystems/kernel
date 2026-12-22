// SPDX-License-Identifier: Apache-2.0
// Test-only adaptation of Tenzro's tenzro-ffi recorded transport fixture.
// Copyright 2024-2026 Tenzro Foundation. These software keys have no authority.
use serde_json::json;
use tenzro_light::{
    identity,
    testkit::{CHAIN_ID, GENESIS, Net, State},
};
use tenzro_types::{
    identity::{RegisterIdentityPayload, RegistrationProof},
    primitives::Address,
};
fn main() {
    let reference = std::env::args().nth(1).unwrap();
    let net = Net::new(4);
    let did = "did:tenzro:human:7f1c";
    let agent = "did:tenzro:machine:55ac";
    let escrow = "a1".repeat(32);
    let mut snapshots = vec![];
    let mut previous = None;
    for (i, status) in ["Funded", "Released"].iter().enumerate() {
        let mut cp = net.checkpoint(5 + i as u64);
        if let Some(prev) = previous {
            cp.prev = prev;
        }
        let mut entries = vec![(
            "network:chain_id".to_string(),
            CHAIN_ID.to_le_bytes().to_vec(),
        )];
        for (id, kind, key) in [(did, "human", 7u8), (agent, "machine", 8u8)] {
            let record = RegisterIdentityPayload {
                did: id.into(),
                identity_type: kind.into(),
                display_name: "Test".into(),
                controller_pubkey: vec![key; 1952],
                key_type: "ML-DSA-65".into(),
                wallet_id: "w".into(),
                wallet_address: Address::new([key; 32]),
                slh_dsa_verifying_key: vec![key; 48],
                metadata: Default::default(),
                proof: RegistrationProof::Hardware {
                    signature: Default::default(),
                },
            };
            entries.push((
                identity::registration_slot(id),
                serde_json::to_vec(&record).unwrap(),
            ));
        }
        // Model native ConsumerSignature escrow state. No VM transaction or transfer.
        let account = json!({"escrow_id":escrow,"payer":Address::new([7;32]),"payee":Address::new([9;32]),"asset_id":"TNZO","amount":42,"claimed":if i==0 {0}else{42},"usd_e6":0,"created_at":1800000001000u64,"expires_at":1800000060000u64,"status":status,"release_conditions":"ConsumerSignature","approved_by":null,"reference":reference});
        entries.push((
            format!("escrow:{escrow}"),
            serde_json::to_vec(&account).unwrap(),
        ));
        let slots: Vec<_> = entries
            .iter()
            .map(|(slot, v)| (identity::system_slot(slot), v))
            .collect();
        let data: Vec<_> = slots
            .iter()
            .map(|(key, v)| ("state", key.as_slice(), v.as_slice()))
            .collect();
        let state = State::new(cp.state_height, &data);
        cp.state_root = state.root();
        previous = Some(cp.digest());
        let (cert, sessions) = net.certify(&cp, &[0, 1, 2]);
        let mut calls = vec![
            json!({"method":"tenzro_getCheckpointCertificate","params":{},"result":{"epoch":0,"certificate":format!("0x{}",hex::encode(bincode::serialize(&cert).unwrap())),"sessions":format!("0x{}",hex::encode(bincode::serialize(&sessions).unwrap()))}}),
        ];
        for slot in [
            identity::registration_slot(did),
            identity::revocation_slot(did),
            identity::registration_slot(agent),
            identity::revocation_slot(agent),
            format!("escrow:{escrow}"),
        ] {
            let params = json!({"height":cp.state_height,"namespace":"state","key":hex::encode(identity::system_slot(&slot))});
            calls.push(json!({"method":"tenzro_getStateProof","params":params,"result":state.reply(&params).unwrap()}));
        }
        snapshots.push(calls);
    }
    println!(
        "{}",
        json!({"anchor":{"chain":CHAIN_ID,"genesis":hex::encode(GENESIS),"epoch":0,"committeeRoot":hex::encode(net.anchor().committee_root),"committeeReply":json!({"members":format!("0x{}",hex::encode(bincode::serialize(&net.members).unwrap()))}).to_string()},"snapshots":snapshots})
    );
}
