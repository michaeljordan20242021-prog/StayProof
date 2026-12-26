import {pathToFileURL} from 'node:url'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {createServer} from 'node:http'
import {api} from './api.mjs'
const read=file=>readFileSync(new URL(file,import.meta.url),'utf8')
export function database(){
  const sql=new DatabaseSync(':memory:')
  sql.exec(read('schema.sql'))
  return {prepare:s=>({bind:(...values)=>({first:async()=>sql.prepare(s).get(...values)??null})})}
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const db=database()
  const snapshot=JSON.parse(read('evidence.json'))
  const playback=async path=>path.startsWith('operations/')?snapshot.operation:snapshot.transaction
  const port=Number(process.argv[process.argv.indexOf('--port')+1])||8080
  const host=process.argv.includes('--host')?'0.0.0.0':'127.0.0.1'
  createServer(async (req,res)=>{
    const path=req.url.split('?')[0]
    if(path==='/api/desk'||path==='/api/replay'){
      const replay=path==='/api/replay'
      let body=''
      for await(const c of req){body+=c;if(body.length>512){res.writeHead(413);res.end();return}}
      const r=await api(new Request('http://'+req.headers.host+path,{method:req.method,headers:req.headers,body:req.method==='POST'?body:undefined}),db,replay?playback:undefined,replay)
      res.writeHead(r.status,Object.fromEntries(r.headers));res.end(await r.text());return
    }
    res.setHeader('content-type','text/html; charset=utf-8')
    res.end(read(path==='/classic'?'../index.html':'desk.html'))
  }).listen(port,host,()=>console.log('StayProof ready on port '+port))
}
