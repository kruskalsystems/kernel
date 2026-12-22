/* tslint:disable */
/* eslint-disable */

/**
 * A light client of one chain.
 */
export class LightClient {
    free(): void;
    [Symbol.dispose](): void;
    /**
     * Checks a `tenzro_getCheckpointCertificate` reply of the current epoch
     * and makes its checkpoint the newest; returns it as JSON.
     */
    advance(reply_json: string, now_ms: bigint, max_age_ms: bigint, max_ahead_ms: bigint): string;
    /**
     * The epoch of the committee the client trusts now.
     */
    epoch(): bigint;
    /**
     * Moves the client through every epoch handover until it trusts the
     * committee of `epoch`; resolves when it does.
     */
    follow(epoch: bigint): Promise<any>;
    /**
     * `did`'s key history and the head of its logs, proven against the
     * newest certified checkpoint, as JSON: `epochs` oldest first, each with
     * `version`, `ml_dsa`, `effective_from_ms`,
     * `compromised_from_ms` and `next_commitment`. A record made at time t
     * was signed with the newest key in force at t, unless that key was
     * declared compromised at or before t.
     */
    key_history(did: string, now_ms: bigint, max_age_ms: bigint, max_ahead_ms: bigint): Promise<any>;
    /**
     * The newest checkpoint the client accepted, as JSON.
     */
    latest(): string | undefined;
    /**
     * A client trusting the committee of `epoch` whose root is
     * `committeeRoot` (32 bytes, hex). `committeeReplyJson` is a node's reply
     * to `tenzro_getCommittee` for that epoch; its members are kept only when
     * they hash to the root.
     */
    constructor(transport: Function, chain_id: bigint, genesis_hash: string, epoch: bigint, committee_root: string, committee_reply_json: string);
    /**
     * `did`'s keys and whether it is revoked, proven against the newest
     * certified checkpoint, as JSON; `null` is a proof that the DID is not
     * registered.
     */
    resolve_identity(did: string, now_ms: bigint, max_age_ms: bigint, max_ahead_ms: bigint): Promise<any>;
    /**
     * A client from bytes `save` wrote, refused when damaged, of another
     * chain, or behind `atLeastIndex`.
     */
    static restore(transport: Function, saved: Uint8Array | number[], chain_id: bigint, genesis_hash: string, at_least_index: bigint): LightClient;
    /**
     * The client's state for the caller to keep.
     */
    save(): Uint8Array;
    /**
     * The value (hex) of the entry (`namespace`, `keyHex`) in the state of
     * the newest certified checkpoint, checked against its root; `null` is
     * a proven absence.
     */
    state_value(namespace: string, key_hex: string, now_ms: bigint, max_age_ms: bigint, max_ahead_ms: bigint): Promise<any>;
    /**
     * Follows the node to its newest certified checkpoint, through every
     * epoch handover since the client's committee; resolves to the
     * checkpoint as JSON. It must be within the clock's bounds.
     */
    sync(now_ms: bigint, max_age_ms: bigint, max_ahead_ms: bigint): Promise<any>;
}

export type InitInput = RequestInfo | URL | Response | BufferSource | WebAssembly.Module;

export interface InitOutput {
    readonly memory: WebAssembly.Memory;
    readonly __wbg_lightclient_free: (a: number, b: number) => void;
    readonly lightclient_advance: (a: number, b: number, c: number, d: bigint, e: bigint, f: bigint) => [number, number, number, number];
    readonly lightclient_epoch: (a: number) => bigint;
    readonly lightclient_follow: (a: number, b: bigint) => any;
    readonly lightclient_key_history: (a: number, b: number, c: number, d: bigint, e: bigint, f: bigint) => [number, number, number];
    readonly lightclient_latest: (a: number) => [number, number, number, number];
    readonly lightclient_new: (a: any, b: bigint, c: number, d: number, e: bigint, f: number, g: number, h: number, i: number) => [number, number, number];
    readonly lightclient_resolve_identity: (a: number, b: number, c: number, d: bigint, e: bigint, f: bigint) => [number, number, number];
    readonly lightclient_restore: (a: any, b: number, c: number, d: bigint, e: number, f: number, g: bigint) => [number, number, number];
    readonly lightclient_save: (a: number) => [number, number];
    readonly lightclient_state_value: (a: number, b: number, c: number, d: number, e: number, f: bigint, g: bigint, h: bigint) => [number, number, number];
    readonly lightclient_sync: (a: number, b: bigint, c: bigint, d: bigint) => any;
    readonly wasm_bindgen_14c3021ecda87daf___convert__closures_____invoke___js_sys_ef4243e56d4663f4___Function_fn_wasm_bindgen_14c3021ecda87daf___JsValue_____wasm_bindgen_14c3021ecda87daf___sys__Undefined___js_sys_ef4243e56d4663f4___Function_fn_wasm_bindgen_14c3021ecda87daf___JsValue_____wasm_bindgen_14c3021ecda87daf___sys__Undefined_______true_: (a: number, b: number, c: any, d: any) => void;
    readonly wasm_bindgen_14c3021ecda87daf___convert__closures_____invoke___wasm_bindgen_14c3021ecda87daf___JsValue__core_37ee0ce0c4cd57d5___result__Result_____wasm_bindgen_14c3021ecda87daf___JsError___true_: (a: number, b: number, c: any) => [number, number];
    readonly __wbindgen_malloc: (a: number, b: number) => number;
    readonly __wbindgen_realloc: (a: number, b: number, c: number, d: number) => number;
    readonly __wbindgen_free: (a: number, b: number, c: number) => void;
    readonly __wbindgen_exn_store: (a: number) => void;
    readonly __externref_table_alloc: () => number;
    readonly __wbindgen_externrefs: WebAssembly.Table;
    readonly __wbindgen_destroy_closure: (a: number, b: number) => void;
    readonly __externref_table_dealloc: (a: number) => void;
    readonly __wbindgen_start: () => void;
}

export type SyncInitInput = BufferSource | WebAssembly.Module;

/**
 * Instantiates the given `module`, which can either be bytes or
 * a precompiled `WebAssembly.Module`.
 *
 * @param {{ module: SyncInitInput }} module - Passing `SyncInitInput` directly is deprecated.
 *
 * @returns {InitOutput}
 */
export function initSync(module: { module: SyncInitInput } | SyncInitInput): InitOutput;

/**
 * If `module_or_path` is {RequestInfo} or {URL}, makes a request and
 * for everything else, calls `WebAssembly.instantiate` directly.
 *
 * @param {{ module_or_path: InitInput | Promise<InitInput> }} module_or_path - Passing `InitInput` directly is deprecated.
 *
 * @returns {Promise<InitOutput>}
 */
export default function __wbg_init (module_or_path?: { module_or_path: InitInput | Promise<InitInput> } | InitInput | Promise<InitInput>): Promise<InitOutput>;
