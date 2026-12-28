let sceneStart=0,stoppedAt=0
let cinema=false,film=[],cursor=-1,rate=10,rolling=true,pilot,alarm
function watchStart(){
 rate=[1,10,25,100].includes(+params.get("watch"))?+params.get("watch"):10;cinema=true;document.body.classList.add('cinema');$('live').textContent='● AI theatre'
 $('invite').textContent='Play now ↗';$('controller').hidden=true
 pilot=newPilot();zoom=1.04;cx=8.9;cz=6.75
 if(params.has('launch')){
 for(let i=0;i<120;i++){
 let f=pilot();film.push(f)
 if(f.a.op==='fly'||f.a.op==='done')break
 }
 cursor=film.length-2
 }
 watchStep(1)
}
function schedule(){
 clearTimeout(alarm)
 if(rolling)alarm=setTimeout(()=>document.hidden?schedule():watchStep(1),passageTime(film[cursor]))
}
function watchStep(d){
 cursor=Math.max(0,cursor+d)
 if(cursor===film.length)film.push(pilot())
 let f=film[cursor]
 if(f.a.op==='done')rolling=false
 sceneStart=performance.now();stoppedAt=sceneStart+passageTime(f)*.52
 if(!P||P.k!==f.p.k){cx=8.9;cz=6.75}
 S={...f,tick:Date.now(),now:Date.now()};P=f.p
 terrainTiles={...S.w.marks,...S.w.tiles};dirty=true;worldRevision++
 selected=['buy','build','mine'].includes(f.a.op)?f.a.opts.i:spawn[0]
 populate();watchUI();schedule()
}
function watchUI(){
 let f=film[cursor],a=f.a,final=a.op==='done'&&f.colonies.length===32
 expeditionChart(f)
 $('stats').textContent='Day '+f.day+'   ·   '+planet(P.k).name+'   ·   '+f.w.health+'% health   ·   '+P.pop+' residents'+(P.era>=6?'   ·   '+f.colonies.length+'/32 worlds':'')
 let controls=btn('↤ Restart','rewind')+btn('− Day','back')+btn(final?'Replay':rolling?'Ⅱ Pause':a.op==='done'?'Settle all 32 →':'▶ Resume','play')+btn('+ Day','step')+[1,10,25,100].map(x=>btn(x+'×','rate',x,x===rate?'active':'')).join('')
 if(nav.innerHTML!==controls)nav.innerHTML=controls
 let past=film.slice(0,cursor+1),log=past.slice(-6).reverse()
 panel.innerHTML='<small>AI expedition · '+rate+'×</small><h1>'+eras[P.era-1]+'</h1><div class="agenda"><small>Era '+P.era+' / 10 · Day '+f.day+'</small><progress max="10" value="'+P.era+'"></progress><b>'+a.label+'</b><p>'+(a.why|| (f.phase==='flight'?'In orbit → '+f.location:f.phase==='surface'?'Exploring '+f.location:f.sites+' parcels · '+P.bag.data+' data · '+P.bag.power+' power'))+'</p></div>'+
 (a.op==='done'?'<h2>'+(final?'Expedition complete':'Campaign complete')+'</h2><p>'+ (final?'32 worlds settled. Replay or choose any milestone below.':'Choose Settle all 32 to keep exploring beyond the campaign.')+'</p>':'')+
 (film.some(x=>x.a.op==='fly')?btn('Replay first launch','launchReplay'):'')+'<small>Decision log</small>'+log.map(x=>'<p><b>'+x.day+'</b>　'+x.a.label+'</p>').join('')+'<hr><small>Jump to a milestone</small>'+film.map((x,i)=>!i||film[i-1].p.era!==x.p.era||x.a.op==='done'?btn('Day '+x.day+' · '+(x.a.op==='done'?x.a.label:eras[x.p.era-1]),'jump',i):'').join('')+'<p>A rules-based steward plays a separate world. Each turn uses the same production, ecology and building rules as live play. Speed sets the target clock. Your saves are untouched.</p>'
 focusPad()
}
function watchAction(op,v){
 if(op==='launchReplay'){rolling=true;panel.scrollTop=0;return watchStep(film.findIndex(x=>x.a.op==='fly')-cursor)}
 if(op==='rate'){rate=+v;watchUI();schedule();return}
 if(op==='play'){
 if(film[cursor].a.op==='done'&&film[cursor].colonies.length===32)cursor=-1
 if(rolling)stoppedAt=performance.now()
 rolling=!rolling
 if(rolling&&cursor>=0&&film[cursor].a.op!=='done'){sceneStart=performance.now()-(stoppedAt-sceneStart);watchUI();schedule();return}
 if(rolling)return watchStep(1)
 watchUI();schedule();return
 }
 if(['step','back','rewind','jump'].includes(op)){
 rolling=false
 if(op==='step'&&film[cursor].a.op==='done'&&film[cursor].colonies.length===32)return
 watchStep(op==='rewind'?-cursor:op==='jump'?+v-cursor:op==='step'?1:-1)
 }
}
function expeditionChart(f){
 let el=$('atlas');el.hidden=f.p.era<6
 if(el.hidden)return
 let points=Array.from({length:32},(_,i)=>[14+26*(i>>2)+rand(i)*13,12+i%4*20+rand(43+i)*11])
 let targetId=f.phase==='flight'?f.p.dest:f.p.k
 let trail=f.colonies.map(k=>points[k].join(',')).join(' ')
 el.innerHTML='<div><svg width="224" height="98" viewBox="0 0 224 98">'+
 '<path stroke="#40524a" d="M0 25H224 M0 50H224 M0 75H224 M56 0V98 M112 0V98 M168 0V98"/>'+
 '<polyline points="'+trail+'" stroke="#b49158" fill="none"/>'+
 points.map(([x,y],i)=>'<circle cx="'+x+'" cy="'+y+'" r="'+(f.colonies.includes(i)?3:1.6)+'" fill="'+(f.colonies.includes(i)?'#ffdd87':'#93a599')+'"/>'+(i===targetId?'<circle cx="'+x+'" cy="'+y+'" r="7" stroke="#ff8651" fill="none" stroke-width="2"/>':'')).join('')+'</svg>'+f.colonies.length+'/32 · '+f.location+'</div>'
}

// Keep the first voyage legible at high speed. Later expeditions accelerate.
function passageTime(f){
 let minimum={fly:4700,aim:950,auto:2600,land:1900,scan:750}[f.a.op]||0
 return Math.max(5000/rate,minimum*(f.colonies.length===1?1:f.colonies.length<4?.45:.045))
}
function voyage(g,now){
 let f=film[cursor],op=f.a.op
 if(!['fly','aim','auto','land','scan'].includes(op))return
 let q=clamp(((rolling?now:stoppedAt)-sceneStart)/passageTime(f),0,1)
 if(!rolling)now=stoppedAt
 let launch=op==='fly',arrival=op==='land'||op==='scan',close=op==='scan'?1:arrival?q:0
 let targetId=launch?f.colonies.length:op==='scan'||arrival?film[cursor-1].p.dest:P.dest
 let center=W>740?(W-280)*.5:W*.5,mid=H*(W>740?.49:.36),unit=Math.min(W>740?W-310:W,H*.78)
 let ascent=launch?q*q:1,fade=clamp((ascent-.03)*4,0,1)
 let dock=Object.keys(S.w.tiles).find(i=>S.w.tiles[i].kind==='port')??spawn[0],l=lot(+dock,P.k)
 let [sx,sy]=project(l.x,surfaceY(l.x,l.z,P.k)+.73,l.z)
 let travel=op==='auto'?q:arrival?1:0
 g.save()
 if(fade){
 g.globalAlpha=fade
 let sky=g.createLinearGradient(0,0,0,H)
 sky.addColorStop(0,'#050a1e');sky.addColorStop(.52,'#121b3a');sky.addColorStop(1,launch&&q<.7?'#619ab4':'#253456')
 g.fillStyle=sky;g.fillRect(0,0,W,H)
 for(let i=0;i<540;i++){
 let v=rand(i+38),x=(rand(i+902)*W+W*3-travel*W*(.5+v))%W,y=(rand(i+82)*H+ascent*H*v)%H
 g.fillStyle=i%9?'#e0edff':'#ffdc9d';g.fillRect(x,y,1+v+(op==='auto'?sin(q*Math.PI)*v*24:0),1+v)
 }
 if(launch){
 let y=H*(.45+.62*ascent),r=W*1.35
 globe(g,center,y+r,r,0,true)
 }
 let x=center+unit*(.37-.16*travel-.21*close),y=mid+unit*(-.22+.12*travel+.58*close)
 let radius=unit*(.055+.14*travel+.45*close)
 globe(g,x,y,radius,targetId,true)
 }
 g.globalAlpha=1
 let x=launch?sx+(center-sx)*fade-unit*.2*ascent:center+unit*(-.2+.22*travel),y=launch?sy+(mid-sy)*fade-unit*.035*ascent:mid+unit*(-.035-.07*travel-.15*close+.18*close*close)
 let tilt=launch?1.38*ascent:1.38-close*1.38
 let r=unit*(launch?.046+.08*sin(q*Math.PI):.046+.034*sin(travel*Math.PI)+close*.026)
 g.save();g.translate(x,y);g.rotate(tilt);g.scale(r,r)
 for(let i=0;i<32;i++){
 let t=(now*.0017+i*.071)%1
 disk(g,(rand(i*7)-.5)*t*.65,.39+t*1.25,.16*(1-t)+.01,'rgba(255,193,98,'+(1-t)+')')
 }
 poly(g,[[-.14,.4],[0,1.33+.13*sin(now*.04)],[.14,.4]],'#ff963b')
 poly(g,[[-.09,.4],[0,1.09],[.09,.4]],'#fff8b6')
 for(let a of [-1,1])poly(g,[[0,-.14],[a*.34,.32],[a*.34,.56],[0,.34]],'#da5a37')
 disk(g,0,-.09,.17,'#f9f1da',.6)
 poly(g,[[-.128,-.47],[0,-.8],[.128,-.47]],'#e55c3d')
 disk(g,0,-.23,.11,'#37465d');disk(g,-.02,-.255,.065,'#81d7f5')
 g.fillStyle='#616974';g.fillRect(-.115,.36,.23,.1);g.restore()
 let text=launch?(q<.47?'LIFTOFF':'LEAVING ATMOSPHERE'):arrival?'DESCENT':op==='aim'?'COURSE SET':'ORBITAL APPROACH'
 if(!cleanHud){g.fillStyle='#102f29ed';g.fillRect(center-141,95,282,39);g.font='bold 13px system-ui';g.textAlign='center';g.fillStyle='#efffc7';g.fillText(text+'  ·  '+planet(targetId).name,center,120)}
 g.restore()
}
