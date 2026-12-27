import {createReadStream,existsSync} from 'node:fs'
import http from 'node:http'
import {DatabaseSync} from 'node:sqlite'
import './bundle.mjs'
let db=new DatabaseSync(process.argv[1].endsWith('test.mjs')?':memory:':(process.env.DATABASE_PATH||'worlds.sqlite'),{timeout:3000})
export const DB={prepare(sql){let stmt=db.prepare(sql),args=[];return {bind(...a){args=a;return this},async run(){return {meta:stmt.run(...args)}},first(){return stmt.get(...args)}}}}
const worker=(await import('./worker/index.js')).default
if(process.argv[1].endsWith('local.mjs'))http.createServer(async(req,res)=>{
 // A locally supplied licensed GLB takes precedence over the free model.
 const yuzu=new URL('./src/yuzu.glb',import.meta.url)
 if(req.url==='/yuzu.glb'&&req.method==='GET'&&existsSync(yuzu)){
  res.writeHead(200,{'Content-Type':'model/gltf-binary','Cache-Control':'no-cache'})
  createReadStream(yuzu).on('error',()=>res.end()).pipe(res);return
 }
 const asset=/^\/field\/(buck|doe|fawn|bear|cub|cougar|rabbit|heron|fish|bird|bee|worker|soldier|worm|flea)\.glb$/.exec(req.url)
 if(asset&&req.method==='GET'){
  res.setHeader('Content-Type','model/gltf-binary')
  res.setHeader('Content-Encoding','gzip')
  res.setHeader('Cache-Control','public,max-age=86400')
  createReadStream(new URL('./src/field/'+asset[1]+'.glb.gz',import.meta.url))
   .on('error',()=>{if(!res.headersSent){res.removeHeader('Content-Encoding');res.writeHead(404)}res.end()}).pipe(res)
  return
 }
 let body='',bytes=0;for await(let chunk of req){bytes+=chunk.length;if(bytes>4096){res.writeHead(413,{'Connection':'close'});res.end('Request too large');return}body+=chunk}
 try{let r=await worker.fetch(new Request('http://localhost'+req.url,{method:req.method,body:body||undefined}),{DB})
 res.writeHead(r.status,Object.fromEntries(r.headers));res.end(Buffer.from(await r.arrayBuffer()))}catch{if(!res.headersSent)res.writeHead(500);res.end('Server error')}
}).listen(Number(process.argv.includes('--port')?process.argv[process.argv.indexOf('--port')+1]:process.env.PORT||8080),'0.0.0.0')
