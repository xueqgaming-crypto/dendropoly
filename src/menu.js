// Slots are browser-local bookmarks. Only a solo owner can erase a server world.
const menu=document.createElement('dialog')
menu.id='intermission'
document.body.append(menu)
let menuPage='',menuBusy=false,pendingSlot=-1,wasRolling=false,wasPlaying=false,skipUnlock=false
function slots(){
 let a=[]
 try{a=JSON.parse(localStorage.getItem('valleySlots')||'[]')}catch{}
 if(!Array.isArray(a))a=[]
 return [0,1,2].map(i=>/^[a-f0-9-]{36}$/.test(a[i]?.code||'')?a[i]:null)
}
function saveSlots(a){localStorage.setItem('valleySlots',JSON.stringify(a))}
function importSlots(){
 let a=slots()
 for(let id of [localStorage.recent,localStorage.previous]){
 if(id&&localStorage['d-'+id]&&!a.some(s=>s?.code===id)&&a.includes(null))a[a.indexOf(null)]={code:id}
 }
 saveSlots(a)
}
function rememberWorld(data,join){
 let a=slots(),i=a.findIndex(s=>s?.code===code)
 if(i<0&&join){
 let wanted=Number(params.get('slot'))-1
 i=Number.isInteger(wanted)&&wanted>=0&&wanted<3&&!a[wanted]?wanted:a.indexOf(null)
 }
 if(i<0)return
 let state={code,seed:data.seed||0,era:data.p.era,day:data.day,k:data.p.k,players:data.crew.length,...(data.p.story?{story:true,chapter:Math.min(storyChapters.length,storyPosition(data.p).j+1),complete:!!data.p.story.finished}:{})}
 if(JSON.stringify(a[i])!==JSON.stringify(state)){a[i]=state;saveSlots(a)}
}
function releasePointer(){
 if(document.pointerLockElement){skipUnlock=true;document.exitPointerLock?.()}
}
function escapeMenu(){
 if(menuBusy)return
 if(menu.open){if(menuPage==='confirm')return paintMenu();closeMenu();return}
 if(!P)return
 keys={};edgeTurn=0;lookDrag=drag=held=null;padWalk=false;padKeys={};canvas.style.transform=cache.style.transform=''
 releasePointer();document.body.classList.add('suspended')
 wasRolling=cinema&&rolling;wasPlaying=!music.paused;music.pause();stormSound.pause()
 if(windGain)windGain.gain.value=0
 if(wasRolling){rolling=false;stoppedAt=performance.now();clearTimeout(alarm)}
 menu.showModal();paintMenu()
 if(!cinema&&!choosing&&S.crew.length===1)send('pause')
}
function closeMenu(){
 if(menuBusy)return
 menu.close();document.body.classList.remove('suspended')
 last=performance.now()
 if(wasPlaying)music.play().catch(()=>{})
 if(front&&!music.paused)stormSound.play().catch(()=>{})
 if(wasRolling){rolling=true;sceneStart+=performance.now()-stoppedAt;schedule()}
 if(!cinema&&!choosing)send('resume')
}
function menuButton(text,op,i=-1,cls=''){return '<button class="'+cls+'" data-menu="'+op+'" data-i="'+i+'">'+text+'</button>'}
function paintMenu(page='home',i=-1,msg=''){
 menuPage=page;pendingSlot=i
 let a=slots(),active=a.findIndex(s=>s?.code===code),b=menuButton
 let status=cinema?'AI expedition':choosing?'New valley':S.crew.length>1?'Shared world · clock continues':'Solo · '+(S.paused?'paused':'saving…')
 let html='<small>'+status+'</small><h1>Dendropoly</h1>'
 if(page==='confirm'){
 let shared=a[i].players>1
 html+='<h2>'+(shared?'Remove link to':menu.dataset.action==='reset'?'Reset':'Delete')+' slot '+(i+1)+'?</h2><p>'+(shared?'Only this browser’s shortcut will be removed. The shared world stays online.':'This permanently erases this solo world, including its buildings and colonies. This cannot be undone.')+(menu.dataset.action==='reset'?' You’ll start a new valley in this slot.':'')+'</p>'+b('Cancel','cancel')+b(shared?'Remove shortcut':menu.dataset.action==='reset'?'Erase and restart':'Permanently delete','confirm',i,'danger')
 }else{
 html+=b('Resume','resume',-1,'main')+b('Wildlife guide','guide')
 html+='<h2>Saved worlds</h2>'+(choosing&&!a.includes(null)?'<p>All three slots are occupied. Load one or free a slot to start a new valley.</p>':'')
 for(let j=0;j<3;j++){
 let item=a[j],current=j===active&&!choosing&&!cinema
 html+='<section class="slot '+(current?'here':'')+'"><b>0'+(j+1)+'　'+(!item?'Empty':item.day?planet(item.k).name:'Saved world')+(current?' · Current':'')+'</b>'
 if(item)html+='<p>'+(item.day?'Day '+item.day+' · Era '+item.era+' · '+(item.story?(item.complete?'Story complete':'Story chapter '+item.chapter):item.players>1?'Shared':'Solo'):'Open to update details')+'</p>'+b(current?'Resume':'Load','load',j)+b('Reset','reset',j)+b(item.players>1?'Unlink':'Delete','delete',j,'remove')
 else html+=b('New sandbox','new',j)+b('New story','story',j,'main')
 html+='</section>'
 }
 if(active<0&&!cinema&&!choosing)html+='<p>This world has no slot. Bookmark its URL or free a slot and reopen it.</p>'
 html+='<p>Autosaves are linked to this browser. Esc returns to play.</p>'
 }
 menu.innerHTML=html+'<p role="status" class="remove"></p>'
 menu.querySelector('[role=status]').textContent=msg
 menu.querySelector('button')?.focus()
}
menu.oncancel=e=>{e.preventDefault();escapeMenu()}
menu.onclick=async e=>{
 e.stopPropagation()
 let el=e.target.closest('[data-menu]');if(!el||menuBusy)return
 let op=el.dataset.menu,i=+el.dataset.i,a=slots(),s=a[i]
 if(op==='resume')return closeMenu()
 if(op==='guide'){openFieldGuide();return}
 if(op==='cancel')return paintMenu()
 if(op==='load'){if(s.code===code&&!choosing&&!cinema)return closeMenu();location.href='?world='+s.code;return}
 if(op==='new'||op==='story'){location.href='?new&slot='+(i+1)+(op==='story'?'&story':'');return}
 if((op==='delete'||op==='reset')&&!s)return paintMenu()
 if(op==='delete'||op==='reset'){
 menu.dataset.action=op;menu.dataset.confirmCode=s.code;return paintMenu('confirm',i)
 }
 if(op!=='confirm'||!s||s.code!==menu.dataset.confirmCode)return paintMenu()
 menuBusy=true;el.disabled=true
 try{
 if(!(s.players>1)){
 let res=await fetch('/play',{method:'POST',body:JSON.stringify({op:'erase',code:s.code,key:localStorage['d-'+s.code]})})
 let answer=await res.json()
 if(!answer.erased){
 if(answer.shared){a[i].players=2;saveSlots(a)}
 throw Error(answer.error||'Could not erase this save.')
 }
 localStorage.removeItem('d-'+s.code)
 }
 let latest=slots()
 if(latest[i]?.code===s.code)latest[i]=null
 saveSlots(latest)
 for(let k of ['recent','previous'])if(localStorage[k]===s.code)localStorage.removeItem(k)
 if(!localStorage.recent&&latest.some(Boolean))localStorage.recent=latest.find(Boolean).code
 if(menu.dataset.action==='reset'||(!choosing&&!cinema&&s.code===code)){location.replace('?new&slot='+(i+1)+(s.story?'&story':''));return}
 paintMenu()
 }catch(err){paintMenu('home',-1,err.message)}
 finally{menuBusy=false}
}
window.addEventListener('keydown',e=>{
 if(e.key==='Escape'){
 e.preventDefault();e.stopImmediatePropagation()
 if(!e.repeat){if(fieldGuide.open)fieldGuide.close();else if(interiorRoom&&!menu.open)closeInterior();else escapeMenu()}
 }else if(menu.open)e.stopPropagation()
},true)
importSlots()
