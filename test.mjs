import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
const source=readFileSync(new URL('./index.html',import.meta.url),'utf8')
const fields=Object.fromEntries([...source.matchAll(/ id="(\w+)"/g)].map(([,name])=>[name,{style:{}}]))
const storage=new Map()
const ctx=vm.createContext({document:{getElementById:k=>fields[k]},AbortSignal,
 navigator:{locks:{request:(_,fn)=>fn()}},
 localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}})
vm.runInContext(source.split('<script>')[1].split('</script>')[0],ctx)
const sample=vm.runInContext('sample',ctx)
let record={...sample}
ctx.fetch=async url=>({ok:true,json:async()=>url.includes('payments?')?{_embedded:{records:[record]}}:url.includes('transactions/')?{memo_type:'text',memo:'JAV-101',hash:sample.transaction_hash}:record})
const click=k=>fields[k].onclick()
const status=s=>assert.ok(fields.status.textContent.includes(s),fields.status.textContent)
assert.equal(fields.op.value,'27146014376869889')
await click('demo');status('details match')
await click('save');status('Assigned to JAV-101')
await click('again');status('already used')
for(const [key,val] of Object.entries({op:'27146014376869888',dest:sample.from,amount:'0.0000011',memo:'abc'})){
 click('reset');await click('demo');fields[key].value=val;ctx.document.oninput()
 assert.ok(fields.save.disabled);await click('demo');status('Unverified')
}
for(const amount of ['0','0.00000001','-1','1e2','922337203685.4775808']){
 click('reset');fields.amount.value=amount;await click('demo');status('Unverified')
}
click('reset')
for(const patch of [{type:'create_account'},{asset_type:'credit_alphanum4'},{transaction_successful:false},{to_muxed:'M'},{id:Number(sample.id)}]){
 record={...sample,...patch};await click('live');status('Unverified')
}
record=sample
await click('load');status('Public example found')
fields.memo.value='BAD';await click('live');status('Unverified')
fields.memo.value='JAV-101';await click('live');status('details match')
await click('save');status('Assigned to TEST-101')
click('reset');await click('live');status('already used')
let release
ctx.fetch=()=>new Promise(resolve=>{release=resolve})
const request=click('live');ctx.document.oninput()
release({ok:true,json:async()=>sample});await request;status('Review changes')
ctx.fetch=async()=>({ok:false});await click('live');status('Unverified')
console.log('PASS • local demo, exact comparison, replay, mocked Horizon, memo, stale response and failure handling')
