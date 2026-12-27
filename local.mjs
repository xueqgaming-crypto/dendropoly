import {createReadStream,existsSync,readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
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
 const sib=new URL('./src/yuzu-siberian.glb',import.meta.url)
 if(req.url==='/yuzu-siberian.glb'&&req.method==='GET'&&existsSync(sib)){
  const bytes=readFileSync(sib)
  if(createHash('sha256').update(bytes).digest('hex')!=='1626e9e3149e65fb276d78b46ec86ff80387b58abff8ed3427541a070e56f638'){
   res.writeHead(422);res.end('Siberian asset mismatch');return
  }
  res.writeHead(200,{'Content-Type':'model/gltf-binary','Cache-Control':'public,max-age=86400'})
  res.end(bytes);return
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
