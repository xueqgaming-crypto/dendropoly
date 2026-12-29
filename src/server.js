let initialized
const reply=x=>Response.json(x,{headers:{'Cache-Control':'no-store'}})
export default {async fetch(req,env){
 const path=new URL(req.url).pathname
 if(path==='/')return new Response(page,{headers:{'Content-Type':'text/html;charset=utf-8','Referrer-Policy':'no-referrer','Cache-Control':'no-store'}})
 if(Object.hasOwn(crewArt,path))return new Response(Uint8Array.from(atob(crewArt[path]),c=>c.charCodeAt(0)),{headers:{'Content-Type':'image/webp','Cache-Control':'public,max-age=86400'}})
 if(path==='/icon.png')return brandIcon?new Response(Uint8Array.from(atob(brandIcon),c=>c.charCodeAt(0)),{headers:{'Content-Type':'image/png','Cache-Control':'public,max-age=3600'}}):new Response('',{status:404})
 if(path==='/yuzu-engine.js'&&req.method==='GET')return typeof yuzuEngine==='string'&&yuzuEngine?new Response(yuzuEngine,{headers:{'Content-Type':'text/javascript;charset=utf-8','Cache-Control':'no-cache'}}):new Response('',{status:503})
 const posePath=/^\/yuzu-pose\/(\d|1[0-5])$/.exec(path)
 if(posePath&&req.method==='GET')return new Response(Uint8Array.from(atob(yuzuPoseData[+posePath[1]]),c=>c.charCodeAt(0)),{headers:{'Content-Type':'application/octet-stream','Cache-Control':'public,max-age=86400'}})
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
 for(let w of Object.values(s.worlds)){w.life.bear??=0;if(trimAnimalTracks(w))changed=true}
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
 if(s.paused&&['join','resume'].includes(a.op)){
  const duration=now-s.paused
  for(const world of Object.values(s.worlds))for(const a of Object.values(world.termites||{})){
   a.start+=duration;a.due+=duration
   for(const j in a.hits)a.hits[j]+=duration
  }
  s.time+=duration;s.paused=0;changed=true
 }
 for(let [k,w] of Object.entries(s.worlds))if(!w.miso){awaken(w,s.day,+k);changed=true}
 // Give a returning defender time to reacquire targets after a pause or disconnect.
 const siege=s.worlds[p.k]?.termites?.[p.id]
 if(siege&&now-p.seen>18000&&siege.due<now+15000){
  const delay=now+15000-siege.due
  siege.start+=delay;siege.due+=delay;changed=true
 }
 if(!p.seen||now-p.seen>6000){p.seen=now;changed=true}
 if(raidStep(s,now))changed=true
 let steps=s.paused?0:Math.floor((now-s.time)/5000)
 if(steps>0){let count=Math.min(steps,4);advance(s,count);s.time=now-(now-s.time)%5000;changed=true}
 // Upgrade pending five-second beam transitions without changing completed
 // worlds or a manually selected Unity ending.
 for(let [k,w] of Object.entries(s.worlds)){
  let event=w.singularity
  if(event?.automatic&&!event.done&&event.choice==='tundra'&&!event.accelerated){
   event.choice='observe';delete event.tundraAt;changed=true
  }
  // Finish an explicitly chosen transition on the authoritative clock even
  // if the initiating browser reloads or a co-op friend is the next to sync.
  if(!s.paused&&event&&!event.done&&event.choice==='tundra'&&event.accelerated&&now>=event.tundraAt){
   if(finishTundra(s,w,+k))changed=true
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
 for(let [k,w] of Object.entries(s.worlds)){if(!w.miso)awaken(w,s.day,+k);trimAnimalTracks(w)}
 for(let x of s.players)if(x.ride!=null){let pilot=s.players[x.ride];Object.assign(x,{mode:pilot.mode,k:pilot.k,dest:pilot.dest,pos:pilot.pos,last:now});if(x.mode!=='flight')x.ride=null}
 let res=await db.prepare('UPDATE saves SET state=?, rev=rev+1 WHERE code=? AND rev=?').bind(JSON.stringify(s),code,row.rev).run()
 if(!res.meta.changes)continue
 }
 // Only reuse a snapshot from this exact save revision and planet.
 const snapshot=code+':'+(row.rev+Number(changed))+':'+p.k
 const unchanged=a.op==='sync'&&!changed&&a.snapshot===snapshot
 return reply({code,snapshot,paused:!!s.paused,seed:s.seed||0,p,now,tick:s.time,day:s.day,w:unchanged?undefined:s.worlds[p.k],colonies:Object.keys(s.worlds).filter(k=>s.worlds[k]&&counts(s.worlds[k],p.id).land).map(Number),crew:s.players.map(({id,k,mode,shared,pos,rival,seen})=>({id,k,mode,shared,rival,online:now-seen<14000,pos:k===p.k?pos:null})),error})
 }
 return reply({error:'Busy world. Try again.'})
 }catch(e){return reply({error:e.message.slice(0,110)})}
}}
