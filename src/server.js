let initialized
// Keep the seated reference separate from the animated guardian. Only a rigged
// asset is eligible for the guardian movement renderer.
const yuzuSources={
 '/yuzu.glb':'https://vinish-models.pages.dev/cats/maine-coon.glb',
 '/yuzu-siberian.glb':'https://cdn.mint.gg/owned-artifacts/ef22e34a0dfcbdcb215a41a19a385bbee51e75423583b16b56b611c2bdab5191'
}
const yuzuCache=new Map(),yuzuDownloads=new Map(),yuzuRetryAt=new Map()
async function yuzuAsset(path){
 if(yuzuCache.has(path))return yuzuCache.get(path)
 if(Date.now()<(yuzuRetryAt.get(path)||0))throw Error('Model temporarily unavailable')
 if(!yuzuDownloads.has(path))yuzuDownloads.set(path,(async()=>{
  const res=await fetch(yuzuSources[path],{signal:AbortSignal.timeout(25000)})
  if(!res.ok||Number(res.headers.get('content-length'))>20000000)throw Error('Model download unavailable')
  const bytes=await res.arrayBuffer()
  if(bytes.byteLength<20||bytes.byteLength>20000000)throw Error('Invalid model length')
  const dv=new DataView(bytes)
  if(dv.getUint32(0,true)!==0x46546c67||dv.getUint32(4,true)!==2||dv.getUint32(8,true)!==bytes.byteLength)throw Error('Invalid GLB')
  if(path==='/yuzu-siberian.glb'){
   const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('')
   if(digest!=='1626e9e3149e65fb276d78b46ec86ff80387b58abff8ed3427541a070e56f638')throw Error('Siberian source does not match uploaded asset')
  }
  yuzuCache.set(path,bytes);return bytes
 })().catch(e=>{yuzuRetryAt.set(path,Date.now()+30000);throw e}).finally(()=>{yuzuDownloads.delete(path)}))
 return yuzuDownloads.get(path)
}
const reply=x=>Response.json(x,{headers:{'Cache-Control':'no-store'}})
export default {async fetch(req,env){
 const path=new URL(req.url).pathname
 if(path==='/')return new Response(page,{headers:{'Content-Type':'text/html;charset=utf-8','Referrer-Policy':'no-referrer','Cache-Control':'no-store'}})
 if(Object.hasOwn(crewArt,path))return new Response(Uint8Array.from(atob(crewArt[path]),c=>c.charCodeAt(0)),{headers:{'Content-Type':'image/webp','Cache-Control':'public,max-age=86400'}})
 if(path==='/icon.png')return brandIcon?new Response(Uint8Array.from(atob(brandIcon),c=>c.charCodeAt(0)),{headers:{'Content-Type':'image/png','Cache-Control':'public,max-age=3600'}}):new Response('',{status:404})
 if(path==='/yuzu-engine.js'&&req.method==='GET')return typeof yuzuEngine==='string'&&yuzuEngine?new Response(yuzuEngine,{headers:{'Content-Type':'text/javascript;charset=utf-8','Cache-Control':'no-cache'}}):new Response('',{status:503})
 if((path==='/yuzu.glb'||path==='/yuzu-siberian.glb')&&req.method==='GET'){
  try{return new Response(await yuzuAsset(path),{headers:{'Content-Type':'model/gltf-binary','Cache-Control':'public,max-age=86400'}})}
  catch(e){return new Response('Guardian asset temporarily unavailable',{status:503,headers:{'Retry-After':'30','Cache-Control':'no-store'}})}
 }
 if(path==='/miso')return new Response(Uint8Array.from(atob(catSheet),c=>c.charCodeAt(0)),{headers:{'Content-Type':'image/webp','Cache-Control':'no-cache'}})
 if(path==='/torch'||path==='/air'||path==='/storm')return new Response(Uint8Array.from(atob(path==='/torch'?torchSound:path==='/storm'?thunder:song),c=>c.charCodeAt(0)),{headers:{'Content-Type':'audio/mpeg','Cache-Control':'public,max-age=86400'}})
 if(path!=='/play'||req.method!=='POST')return new Response('',{status:404})
 try{
 let raw=await req.text();if(raw.length>1300)return reply({error:'Request too large'})
 let a=JSON.parse(raw),db=env.DB,now=Date.now(),code=a.code||crypto.randomUUID()
 requireThat(typeof code==='string'&&/^[0-9a-f-]{36}$/.test(code),'Invalid invitation')
 await(initialized??=db.prepare('CREATE TABLE IF NOT EXISTS saves (code TEXT PRIMARY KEY, rev INTEGER, state TEXT)').run().catch(e=>{initialized=null;throw e}))
 if(a.op==='join'&&(!a.code||a.open===true))await db.prepare('INSERT OR IGNORE INTO saves VALUES (?,0,?)').bind(code,JSON.stringify({seed:Number.isSafeInteger(a.seed)&&a.seed>0&&a.seed<=999999?a.seed:0,day:1,time:now,worlds:{0:{...habitat(),soil:12,clean:35,litter:8,ecoOpening:true,bareStart:true}},players:[]})).run()
 for(let retry=0;retry<7;retry++){
 let row=await db.prepare('SELECT * FROM saves WHERE code=?').bind(code).first()
 requireThat(row,'World unavailable')
 let s=JSON.parse(row.state),p=s.players.find(x=>x.key===a.key),changed=false
 for(let w of Object.values(s.worlds))w.life.bear??=0
 valleySeed=s.seed||0
 if(!p&&a.op==='join'){
 requireThat(s.players.length<4,'Four seats already claimed. Reopen in your original browser.')
 p=player(s.players.length,crypto.randomUUID());if(s.worlds[0].ecoOpening){p.ecoOpening=true;p.coins=8;p.bag={seed:8,wood:8,food:5,ore:0,water:4,power:0,sample:0,data:0,alloy:0,tech:0}}s.players.push(p);changed=true
 }
 requireThat(p,'Reconnect in the original browser')
 if(a.op==='erase'){
 if(s.players.length!==1||p.id!==0)return reply({shared:true,error:'Shared worlds stay online. Choose Unlink to remove this shortcut.'})
 let removed=await db.prepare('DELETE FROM saves WHERE code=? AND rev=?').bind(code,row.rev).run()
 if(!removed.meta.changes)continue
 return reply({erased:true})
 }
 if(s.paused&&['join','resume'].includes(a.op)){s.time+=now-s.paused;s.paused=0;changed=true}
 for(let [k,w] of Object.entries(s.worlds))if(!w.miso){awaken(w,s.day,+k);changed=true}
 if(!p.seen||now-p.seen>6000){p.seen=now;changed=true}
 if(raidStep(s,now))changed=true
 let steps=s.paused?0:Math.floor((now-s.time)/5000)
 if(steps>0){let count=Math.min(steps,4);advance(s,count);s.time=now-(now-s.time)%5000;changed=true}
 // Upgrade pending five-second beam transitions without changing completed
 // worlds or a manually selected Unity ending.
 for(let w of Object.values(s.worlds)){
  let event=w.singularity
  if(event?.automatic&&!event.done&&event.choice==='tundra'){
   event.choice='observe';delete event.tundraAt;changed=true
  }
 }
 let error
 if(a.op==='pause'&&s.players.length===1&&!s.paused){s.paused=now;changed=true}
 if(!['join','sync','pause','resume'].includes(a.op)){
 if(s.paused)return reply({error:'Resume the paused valley first'})
 if(a.seq===p.seq){try{act(s,p,a,now);p.seq++;changed=true}catch(e){error=e.message}}
 else error='State refreshed'
 }
 if(changed){
 for(let [k,w] of Object.entries(s.worlds))if(!w.miso)awaken(w,s.day,+k)
 for(let x of s.players)if(x.ride!=null){let pilot=s.players[x.ride];Object.assign(x,{mode:pilot.mode,k:pilot.k,dest:pilot.dest,pos:pilot.pos,last:now});if(x.mode!=='flight')x.ride=null}
 let res=await db.prepare('UPDATE saves SET state=?, rev=rev+1 WHERE code=? AND rev=?').bind(JSON.stringify(s),code,row.rev).run()
 if(!res.meta.changes)continue
 }
 return reply({code,paused:!!s.paused,seed:s.seed||0,p,now,tick:s.time,day:s.day,w:s.worlds[p.k],colonies:Object.keys(s.worlds).filter(k=>s.worlds[k]&&counts(s.worlds[k],p.id).land).map(Number),crew:s.players.map(({id,k,mode,shared,pos,rival,seen})=>({id,k,mode,shared,rival,online:now-seen<14000,pos:k===p.k?pos:null})),error})
 }
 return reply({error:'Busy world. Try again.'})
 }catch(e){return reply({error:e.message.slice(0,110)})}
}}
