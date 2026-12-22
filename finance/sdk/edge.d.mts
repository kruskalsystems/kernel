export type Order = Readonly<{
  chain:number; genesis:string; app:string; mandate:string; work:string;
  principal:string; principalKey:string; agent:string; agentKey:string; action:string;
  request:string; result:string; payer:string; payee:string;
  asset:'TNZO'; amount:number; expires:number
}>;
export type Anchor = Readonly<{chain:number;genesis:string;epoch:number;committeeRoot:string;committeeReply:string}>;
export type Transport = (method:string,paramsJson:string)=>Promise<string>;
export type Mark = Readonly<{index:number;fingerprint:string}>;
export type Evidence = Mark & Readonly<{at:number;escrowId:string;reference:string;status:'absent'|'hold'|'funded'|'released'}>;
export interface Client {
  sync(now:bigint,age:bigint,ahead:bigint):Promise<string>;
  resolve_identity(did:string,now:bigint,age:bigint,ahead:bigint):Promise<string|null>;
  state_value(namespace:string,key:string,now:bigint,age:bigint,ahead:bigint):Promise<string|null>;
  free():void;
}
export interface Inspection {
  LightClient:new(call:Transport,chain:bigint,genesis:string,epoch:bigint,root:string,committee:string)=>Client;
  call:Transport;anchor:Anchor;order:Order;escrowId:string;now?:()=>number;
  maxAge?:number;maxAhead?:number;previous?:Mark|null;
}
export function commitment(bytes:Uint8Array,salt:Uint8Array):Promise<string>;
export function terms(input:Order):Order;
export function reference(input:Order):Promise<string>;
export function escrowKey(id:string):string;
export function inspect(input:Inspection):Promise<Evidence>;
