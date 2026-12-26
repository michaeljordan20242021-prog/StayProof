import {strict as assert} from 'node:assert'
import {expected as e,api,reconcile} from './api.mjs'
import {database} from './local.mjs'
const db=database()
const op={id:e.id,to:e.to,from:e.from,amount:e.amount,type:'payment',asset_type:'native',transaction_hash:e.tx,transaction_successful:true}
const tx={hash:e.tx,successful:true,operation_count:1,memo_type:'text',memo:e.memo}
for(const change of [{id:Number(e.id)},{to:e.from},{from:e.to},{amount:'12.5000001'},{asset_type:'credit_alphanum4'},{to_muxed:'M'},{transaction_successful:false},{transaction_hash:'other'}])
  assert.ok(reconcile({...op,...change},tx,e.booking))
for(const change of [{memo:'SP-JAV-205'},{memo_type:'id'},{successful:false},{operation_count:2},{hash:'x'}])
  assert.ok(reconcile(op,{...tx,...change},e.booking))
const lookup=async path=>path.startsWith('operations/')?op:tx
const post=(input={},reader=lookup)=>api(new Request('https://example.org/api/desk',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({desk:'f'.repeat(32),host:'Ana',booking:e.booking,action:'claim',...input})}),db,reader)
assert.equal((await post({booking:'JAV-205'})).status,422)
assert.equal((await post({},async()=>{throw Error()})).status,503)
assert.equal((await post({action:'verify'})).status,200)
assert.equal((await (await post({action:'status'})).json()).row,null)
const responses=await Promise.all(Array.from({length:100},(_,i)=>post({host:i%2?'Ana':'Leo'})))
assert.equal(responses.filter(x=>x.status===201).length,1)
assert.equal(responses.filter(x=>x.status===409).length,99)
assert.equal((await post({desk:'a'.repeat(32)})).status,201)
assert.equal((await post({desk:'x'})).status,400)
console.log('PASS: 100 concurrent API calls, 1 credit, 99 conflicts. Separate desk succeeds. Horizon mocked, SQLite real.')

import {readFileSync} from 'node:fs'
import {routePayment} from './api.mjs'
const snapshot=JSON.parse(readFileSync(new URL('evidence.json',import.meta.url)))
assert.equal(reconcile(snapshot.operation,snapshot.transaction,e.booking),null)
const route=routePayment(snapshot.operation,snapshot.transaction)
assert.equal(route.booking,e.booking)
assert.deepEqual(route.rows.map(x=>x.reason),['Amount differs','Match','Memo differs'])
assert.equal(routePayment(op,tx,[e,{...e,booking:'OTHER'}]).booking,null)
assert.equal(routePayment(op,{...tx,memo:'UNKNOWN'}).booking,null)
const playback=async path=>path.startsWith('operations/')?snapshot.operation:snapshot.transaction
const replay=async action=>api(new Request('https://example.org/api/replay',{
 method:'POST',headers:{'content-type':'application/json'},
 body:JSON.stringify({desk:'f'.repeat(32),host:'Leo',booking:e.booking,action})
}),db,playback,true)
assert.equal((await (await replay('status')).json()).row,null)
assert.deepEqual((await (await replay('verify')).json()).route,route)
assert.equal((await replay('claim')).status,201)
assert.equal((await replay('claim')).status,409)
assert.equal((await post()).status,409)
console.log('PASS: saved receipt, three reservations, ambiguous and missing matches, replay isolation and duplicate.')
