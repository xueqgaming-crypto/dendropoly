let falls=[],receipt=null,harvestQueue=[]
function seasonUpdate(data){
 let w=data.w,prev=S?.w
 if(!prev||!w||data.p.k!==P.k){falls=[];receipt=null;return}
 for(let source of ['picked','windfall']){
 for(let [key,item] of Object.entries(w[source]||{})){
 if(prev[source]?.[key]?.until===item.until&&prev[source]?.[key]?.rev===item.rev)continue
 let i=+key,trees=localTrees(prev,i,P.k),t=terrainTiles[i],R=j=>rand(i*100+P.k*99+j)
 for(let j=trees-(item.cut??item.loss);j<trees;j++){
 if(j<0)continue
 let x=tx(i)+.08+R(10+j)*.84,z=tz(i)+.08+R(j+45)*.84
 falls.push({x,z,at:performance.now()+90*(trees-j-1),id:Math.floor(R(j+70)*(t?.kind==='grove'?10:8)),h:.46+R(j+34)*.64})
 }
 if(item.animal){
 let a=residents.findLast(a=>a.type===item.animal&&a.site===i)
 let [x,z]=a?pose(a,Date.now()+offset):[tx(i)+.5,tz(i)+.5]
 falls.push({x,z,at:performance.now(),animal:item.animal,h:.125})
 }
 }}
 let t=w.twister
 if(t?.saved&&!prev.twister?.saved)tell('Yuzu scattered the tornado • '+t.lost+' trees down')
 else if(t&&prev.twister?.start!==t.start)tell('Tornado near '+sector(indexAt(t.x,t.z))+' • Yuzu is running to intercept')
 let h=data.p.harvest
 if(h&&h.n!==P.harvest?.n){
 receipt={...h,at:performance.now(),bag:data.p.bag}
 let entries=Object.entries(h.yieldBag)
 let card=document.createElement('div')
 card.className='haul';card.setAttribute('role','status')
 document.querySelector('.haul')?.remove()
 card.innerHTML='<small>✦ Harvest '+h.n+'　/　'+sector(h.i)+'</small><div>'+entries.map(([key,n])=>'<span>+'+n+' '+key+'<b>'+data.p.bag[key]+' total</b></span>').join('')+'</div>'+(h.salvage|| (h.treeSlot!=null?'Tree harvested':h.cost?'Land acquired · −'+h.cost+' '+h.r:(strain(w,h.i)===4?'Depleted':'Cover '+(100-25*strain(w,h.i))+'%')+' · recovers by day '+w.picked[h.i].until))
 document.body.append(card)
 if(!reduce)card.querySelectorAll('span').forEach((el,j)=>el.animate([{opacity:0,transform:'translateY(15px)'},{opacity:1,transform:'scale(1.16)'},{transform:'scale(1)'}],{duration:540,delay:360+j*120,fill:'backwards'}))
 setTimeout(()=>card.remove(),3300)
 }
}
function fieldEffects(g,map,time){
 if(!S.w)return
 g.save()
 let t=S.w.twister,day=S.day+clamp((Date.now()+offset-S.tick)/5000,0,1)
 if(t){
 let {x,z,f}=funnelAt(t,Math.min(day,t.end??day)),h=Math.max(0,surfaceY(x,z,P.k))
 let dissolve=clamp((day-(t.end??day))*2,0,1),s=time*.001*(reduce?.35:1)
 let density=fxCount(reduce?24:map?64:90);
 for(let j=0;j<density&&dissolve<1;j++){
 let u=j/density,a=s*(5-u*2)+j*2.4,r=(.065+.29*u*u+.08*(1-u)**9)*(1+dissolve*2)
 let X=x+.24*u+.065*sin(6*u+s)*u,Z=z+.15*u
 let p=project(X,h+1.25*u+dissolve*.46,Z)
 if(!p||!map&&p[2]<.12)continue
 let b=map?scale():Math.min(W,W*.66/p[2]),w=b*r
 g.globalAlpha=(1-dissolve)*(.18+.09*sin(a))
 disk(g,p[0]+.43*w*cos(a),p[1]+.16*w*sin(a),w*.84,u<.13?'#775034':sin(a)>.1?'#444743':'#c5bfb0',w*.44)
 if(j%3===0){
 g.globalAlpha=.85*(1-dissolve)
 disk(g,p[0]+w*1.65*cos(a),p[1]+w*.36*sin(a),Math.max(1,b*.014),t.saved?'#fff1ad':j%2?'#493221':'#6f7436',Math.max(1,b*.005))
 }
 }
 }
 g.globalAlpha=1
 falls=falls.filter(a=>time-a.at<1540)
 for(let a of falls){
 let u=clamp((time-a.at)/1150,0,1),p=project(a.x,Math.max(0,surfaceY(a.x,a.z,P.k)),a.z)
 if(!p||!map&&p[2]<.09)continue
 let r=clamp(a.h*(map?scale():W*.66/p[2]),a.animal?12:22,a.animal?85:H*.74)
 g.save();g.globalAlpha=clamp((1.32-u*1.32)*3,0,1)
 g.translate(p[0],p[1]);g.rotate((a.x%1>.5?1:-1)*Math.min(1,u*u*1.8)*1.48)
 if(a.animal){g.scale(r,r);g.translate(0,-.55);creature(g,a.animal,r,1,0)}
 else tree(g,0,0,r,a.id)
 g.restore()
 }
 if(receipt?.salvage&&!receipt.animal&&!reduce){
 let {i,at}=receipt,l=lot(i,P.k),p=project(l.x,Math.max(0,surfaceY(l.x,l.z,P.k)),l.z)
 let u=clamp((time-at)/1080,0,1)
 if(p&&u<1){
 let b=map?scale():Math.min(W,W*.66/Math.max(.1,p[2]))
 g.save();g.globalAlpha=(1-u)*.72
 for(let j=0;j<fxCount(16);j++){
 let x=p[0]+(rand(j)-.5)*b*(.45+.4*u),y=p[1]-b*(.13+.24*rand(j+70))*(1-u*u)
 disk(g,x,y,b*.016,j%2?'#89582f':'#d7b17b',b*.009)
 if(j%3===0)disk(g,x,p[1]-b*.09*u,b*.13*u,'#e5d8b288')
 }
 g.restore()
 }}
 if(receipt&&!reduce){
 let {i,at,yieldBag}=receipt,l=lot(i,P.k),p=project(l.x,Math.max(0,surfaceY(l.x,l.z,P.k)),l.z)
 let x=clamp(p?.[0]??W*.5,64,W-64),y=clamp(p?.[1]??H*.55,120,H-75)
 if(!map){x=W*.5;y=H*.57}
 let keys=Object.keys(yieldBag)
 for(let j=0;j<keys.length*fxCount(6);j++){
 let f=(time-at-j*32)/830
 if(f<0||f>1)continue
 let a=j%keys.length,X=x+(W*.5+(a-(keys.length-1)*.5)*75-x)*f+sin(f*Math.PI)*cos(j*7)*95
 let Y=y+(H*.22-y)*f-sin(f*Math.PI)*(65+35*rand(j))
 g.globalAlpha=Math.min(1,5*(1-f));disk(g,X,Y,8,'#fff0b4')
 disk(g,X,Y,6,({wood:'#9a542b',ore:'#606d73',water:'#3c8da1',food:'#c45538',seed:'#719039'})[keys[a]],5)
 }
 if(time-at>1760)receipt=null
 }
 g.restore()
}
function harvestButton(i){
 let t=S.w.tiles[i],patch=S.w.picked?.[i]
 if(t?.id!=null&&t.id!==P.id&&!S.crew[t.id]?.shared)return ''
 let site=harvestTarget(i)
 if(site==='tree')return btn('Harvest tree · 3 seconds','harvest','','salvage')+'<p>+2 wood · Press again to cancel.</p>'
 if(site)return btn('Dismantle · 5 seconds','harvest','','salvage')+'<p>Clears the entire '+(site==='workshop'?'workshop':plans[site][0])+'. Recover half the materials. Press again to cancel.</p>'
 let {goods,animal,stress,freshCut}=harvestPlan(S.w,i,P.k)
 let status=freshCut?'<p>Freshly exposed minerals · ready to harvest</p>':patch?'<p>'+['','Light use','Thinning','Nearly bare','Depleted'][stress]+' · full recovery on day '+patch.until+'</p><progress max="4" value="'+(4-stress)+'"></progress>':''
 return btn('Harvest · '+sector(i),'harvest','','main')+'<p>'+costText(goods)+(animal?' · takes 1 '+names[animal]:'')+' · −'+(1+stress)+' soil</p>'+status
}
function harvestTarget(i){
 return salvageSite(S.w,i,P.id)||(treeSlots(S.w,i,P.k,terrainTiles).length?'tree':'')
}
function harvestHere(){enqueueHarvest(P.mode==='surface'?parcelInSight():selected)}
function enqueueHarvest(i){
 if(!S.w||cinema||choosing||menu.open)return
 if(queuedDemolition){
 if(queuedDemolition.i===i)return
 return
 }
 if(busy||harvestQueue.length)return;
 harvestQueue.push({i,k:P.k,code,site:harvestTarget(i),at:performance.now()})
 drainHarvest()
}
function drainHarvest(){
 if(busy||queuedDemolition||!harvestQueue.length)return
 if(!S?.w||menu.open||choosing||cinema){harvestQueue=[];return}
 while(harvestQueue.length){
 let job=harvestQueue.shift()
 if(job.code!==code||job.k!==P.k||performance.now()-job.at>400)continue
 let site=harvestTarget(job.i)
 if(site!==job.site)continue
 if(site){
 if(site==='tree'&&P.bag.wood>=500+500*Number(P.parts.includes('Cargo'))){tell('Wood inventory full');continue}
 clearCut()
 let target=queuedDemolition=buildingCut(job.i,site,performance.now())
 function tick(now){
 if(queuedDemolition!==target)return
 if(now-lastCutPaint>65){dirty=true;lastCutPaint=now}
 if(job.code!==code||job.k!==P.k||!S.w||harvestTarget(job.i)!==site||menu.open||choosing||cinema){
 queuedDemolition=null;return
 }
 if(now-target.at<target.duration||busy){requestAnimationFrame(tick);return}
 send('harvest',{i:job.i,salvage:site==='tree'?'':site,treeSlot:target.slot,beam:'harvest'}).finally(()=>{queuedDemolition=null;dirty=true;drainHarvest()})
 }
 requestAnimationFrame(tick)
 break
 }
 send('harvest',{i:job.i,salvage:site,beam:'harvest'})
 break
 }
}
