// This demonstration binds one known deposit to an immutable reservation.
// Never take the expected recipient or the amount due from a claimant.
export const expected = {
  id:'27501809467658241', booking:'JAV-204', memo:'SP-JAV-204',
  amount:'12.5000000', to:'GA7DEG2SUHTKCQHSXFA4BINWXTGLFLQXQ6YOHCSSB537FPBVOTM3HVZX',
  from:'GDUNT6RJTN5ZCOUFW6PEBTAZ2JGFW7JPGHIISYSRLA3H3NAXWGEU4EBA',
  tx:'53b5552899c36506b73dac3842aee8b059a79935934092d5d02d3104bedc3d42'
}
// Three fictional reservations at one property. Two have identical deposits.
const bookings = [
  {booking:'JAV-203', memo:'SP-JAV-203', amount:'18.0000000'},
  {booking:expected.booking, memo:expected.memo, amount:expected.amount},
  {booking:'JAV-205', memo:'SP-JAV-205', amount:expected.amount}
]
export function routePayment(op, tx, reservations=bookings) {
  // Compare only after validating the server-pinned payment in reconcile().
  const rows = reservations.map(({booking,memo,amount})=>({
    booking, amount, memo,
    reason: op.amount!==amount ? 'Amount differs' :
      tx.memo_type!=='text' || tx.memo!==memo ? 'Memo differs' : 'Match'
  }))
  const matches=rows.filter(row=>row.reason==='Match')
  return {rows, booking:matches.length===1 ? matches[0].booking : null}
}
const horizon='https://horizon-testnet.stellar.org/'
export function reconcile(op,tx,booking) {
  const e=expected
  if(op.id!==e.id || op.type!=='payment' || op.transaction_successful!==true ||
    op.transaction_hash!==e.tx || tx.hash!==e.tx || tx.successful!==true ||
    tx.operation_count!==1 || op.asset_type!=='native' || op.to_muxed ||
    op.from!==e.from || op.to!==e.to) return 'Invalid payment or account'
  // Horizon serializes XLM with seven decimals. Require the exact canonical string.
  if(op.amount!==e.amount) return 'Amount mismatch'
  if(booking!==e.booking || tx.memo_type!=='text' || tx.memo!==e.memo) return 'Booking memo mismatch'
  return null
}
async function read(path){
  const res=await fetch(horizon+path,{redirect:'error',signal:AbortSignal.timeout(9000)})
  if(!res.ok) throw Error('Horizon unavailable')
  return res.json()
}
const reply=(body,status=200)=>Response.json(body,{status,headers:{'cache-control':'no-store'}})
export async function api(req,db,lookup=read,replay=false) {
  if(req.method!=='POST' || req.headers.get('content-type')!=='application/json')return reply({error:'JSON POST required'},405)
  const origin=req.headers.get('origin')
  if(origin && origin!==new URL(req.url).origin)return reply({error:'Wrong origin'},403)
  const raw=await req.text()
  if(raw.length>512)return reply({error:'Invalid input'},400)
  let input
  try {input=JSON.parse(raw)}catch{return reply({error:'Invalid JSON'},400)}
  const {desk,action,booking,host}=input||{}
  if(typeof desk!=='string'|| !/^[0-9a-f]{32}$/.test(desk))return reply({error:'Invalid desk'},400)
  const scope=replay ? 'replay:'+desk : desk
  const e=expected
  try {
    if(action==='status'){
      const row=await db.prepare('SELECT booking,created,agent FROM claims WHERE desk=? AND op=?').bind(scope,e.id).first()
      return reply({row})
    }
    if(!['verify','claim'].includes(action)||!['JAV-204','JAV-205'].includes(booking)||!['Ana','Leo'].includes(host))
      return reply({error:'Unsupported demo request'},400)
    let op,tx
    try {
      ;[op,tx]=await Promise.all([lookup('operations/'+e.id),lookup('transactions/'+e.tx)])
    }catch{return reply({error:'Live lookup unavailable. Check again or try the offline example.'},503)}
    const error=reconcile(op,tx,booking)
    if(error)return reply({error},422)
    const route=routePayment(op,tx)
    if(route.booking!==booking)return reply({error:'No unique reservation'},422)
    if(action==='verify')return reply({verified:true,ledger:tx.ledger,route,replay})
    // The database resolves races in one statement. No prior read grants a claim.
    const row=await db.prepare('INSERT INTO claims (desk,op,booking,tx,amount,created,agent) VALUES (?,?,?,?,?,?,?) ON CONFLICT DO NOTHING RETURNING booking,created,agent')
      .bind(scope,e.id,e.booking,e.tx,e.amount,Date.now(),host).first()
    return row?reply({row},201):reply({error:'Already credited'},409)
  }catch{return reply({error:'Could not confirm desk state. Refresh before trying again.'},503)}
}
