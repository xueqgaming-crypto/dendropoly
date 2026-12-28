function storyJournal(){
 const q=storyPosition(P),done=P.story.finished
 if(done)return '<div class="agenda"><small>THE LAST GREEN SIGNAL · COMPLETE</small><h1>Keeper of the Living Valley</h1><p>Yuzu and the NEREA researchers will carry your work beyond these hills. All eight chapters are saved. The world is yours to explore.</p><progress max="'+storyTotal+'" value="'+storyTotal+'"></progress><p>'+storyTotal+' objectives · '+(P.xp||0)+' experience · Day '+P.story.finishedDay+'</p>'+btn('Continue in the sandbox','tab','Land','main')+'</div>'
 const a=storyRecommendation({...S,selected:undefined}),c=q.chapter
 const goals=c.goals.map((g,i)=>'<div class="goal '+(i===q.step?'today':'')+'">'+(i<q.step?'✓ ':i===q.step?'• ':'○ ')+g[1]+'</div>').join('')
 return '<div class="agenda"><small>THE LAST GREEN SIGNAL · CHAPTER '+(q.j+1)+' / '+storyChapters.length+'</small><h1>'+c.title+'</h1><p><b>'+c.speaker+'</b> · '+c.scope+'</p><p>'+c.dialogue+'</p><progress max="'+storyTotal+'" value="'+q.index+'"></progress><small>Current quest · '+(P.xp||0)+' XP</small>'+goals+(a.why?'<p>'+a.why+'</p>':'')+(['wait','done'].includes(a.op)?'<p><b>'+a.label+'</b></p>':btn(a.label+'  ·  RT','storyAction','','main'))+'<p>Follow this one quest at a time. Your progress is autosaved.</p></div>'
}
function performStoryAction(){
 if(!storyActive(P)||busy||choosing||menu.open||cinema||!S?.w)return false
 const a=storyRecommendation({...S,selected:undefined})
 if(!a||['wait','done'].includes(a.op)){tell(a?.label||'Review the journal');return false}
 if(Number.isInteger(a.opts.i)){selected=a.opts.i;dirty=true;watching=null;if(P.mode==='map'){wide=0;cx=tx(selected)+.5;cz=tz(selected)+.5}}
 panel.scrollTop=0;padIndex=0
 return send(a.op,{...a.opts,guided:true})
}
let advice,replaceKey='',replaceUntil=0,guide=true,guideQueued=0,guideRetry=0
function agenda(){
 if(storyActive(P))return '<div class="agenda">'+btn('Current story quest →','tab','Story','main')+'</div>'
 if(unityStep())return ''
 advice=recommend({...S,selected:undefined})
 let {label,op,opts,why}=advice,e=P.era
 let goals=S.w&&P.mode!=='flight'?milestones(P,S.w,S.colonies.length):[]
 return '<div class="agenda"><small>'+(terrestrialPath(P)?'Terrestrial development · Stage '+(terrestrialTier(P)+1):'Era '+e+' / 10 · '+eras[e-1])+'</small><progress max="'+(goals.length||1)+'" value="'+goals.filter(x=>x[1]).length+'"></progress>'+
 (why?'<p>'+why+'</p>':'')+(['wait','done'].includes(op)?'<b>'+label+'</b>':btn(label+(['buy','build','mine'].includes(op)?' · '+sector(opts.i):''),'guide','','main'))+
 (tab==='Era'||P.mode==='flight'||!S.w||!counts(S.w,P.id).land&&P.mode==='surface'?'':btn('View tech tree →','tab','Era'))+'</div>'
}
function techTree(){
 let s=btn('← Return to development','tab','Land','main')+agenda()+'<small>Civilization · '+P.pop+' people</small><h1>Valley journal</h1>'+fieldPlate()+'<p>Each era reveals new projects. Complete these goals to advance.</p>'
 let goals=milestones(P,S.w,S.colonies.length)
 if(terrestrialPath(P))s+='<h2>Homeworld development</h2><p>Completed regional stages: '+terrestrialTier(P)+'. Continue expanding at your own pace.</p>'+btn('Reconsider space exploration','spaceDecision')
 s+=goals.map(([v,ok,label])=>'<div class="goal">'+(ok?'✓ ':'○ ')+label+'</div>').join('')
 s+='<p>Current health '+S.w.health+'% · '+P.bag.data+' data · '+S.colonies.length+' world'+(S.colonies.length===1?'':'s')+'</p>'
 for(let j=1;j<=P.era;j++){
 let now=j===P.era
 s+='<div class="branch '+(now?'today':'')+'"><small>'+(j<P.era?'✓ ':now?'You are here · ':'')+'Era '+j+'</small><h2>'+eras[j-1]+'</h2>'
 for(let [key,[name,era,cost,desc]] of Object.entries(plans))if(era===j)s+='<p><b>'+name+'</b> · '+costText(cost)+'<br>'+desc+'</p>'
 s+='<p><b>'+(j===10?'Finish':'Advance')+'</b> · '+milestones(P,S.w,S.colonies.length,j).map(x=>x[2]).join(', ')+'</p>'
 if(j<10)s+='<p>Reward · '+costText(grants[j])+'</p>'
 if(j===6)s+='<p>Complete 8 modules at the dock. Each takes six stages, 3 alloy, 1 tech, 2 data and 1 power.</p>'
 s+='</div>'
 }
 return s
}
function economy(){
 let team=staffing(P)
 return '<small>Across '+S.colonies.length+' world'+(S.colonies.length===1?'':'s')+'</small><h1>Economy</h1><p>Net change last day · One day every 5 seconds. Trades and construction are separate.</p>'+
 resources.map(r=>{let n=P.flow?.[r]||0;return '<div class="ledger"><b>'+r+'</b><span>'+P.bag[r]+'</span><strong style="color:'+(n<0?'#ae542a':'#26704e')+'">'+(n>0?'+':'')+n+'</strong></div>'}).join('')+
 (P.alerts||[]).map(x=>'<p class="warning">'+x+'</p>').join('')+'<h2>'+P.pop+' residents</h2><p>'+team.map((x,j)=>x+' '+jobs[j]).join(' · ')+'</p><p>Every four days each housing colony needs '+Math.ceil(P.pop/3)+' food and water. New arrivals use one of each.</p>'+
 ['balanced',...jobs].map(x=>btn(x==='balanced'?'Balanced teams':'Prioritize '+x,'policy',x,(P.policy||'balanced')===x?'active':'')).join('')+
 '<p>At home, growers add food to clover meadows and scholars add lab data. Every three smiths add a forge batch.</p><p>Reactor → 3 power<br>Forge → 1 ore + 1 power → 2 alloy<br>Spire → 1 power → 1 tech<br>Lab → 2 data daily and 1 sample every fourth day. The forge conserves power below 12 when you have 16 alloy.</p>'+btn('Restore watershed · 4 credits ('+P.coins+')','restore')+'<hr>'
}
function follow(){
 if(storyActive(P))return performStoryAction();
 if(busy)return;guideQueued=1
 drainGuide()
}
function drainGuide(){
 if(!guideQueued)return
 if(busy){if(!guideRetry)guideRetry=setTimeout(()=>{guideRetry=0;drainGuide()},90);return}
 if(!P||!S||cinema||choosing||menu.open){guideQueued=0;return}
 if(advanceUnity()){guideQueued=0;return}
 let a=recommend({...S,selected:undefined})
 if(!a||['wait','done'].includes(a.op)){guideQueued=0;return}
 guideQueued--
 if(tab==='Era'&&a.op!=='tab')tab=P.mode==='map'?'Land':'Explore'
 if(['ecologyPrompt','genesisPrompt'].includes(a.op)){guideQueued=0;openProgressPrompt(a.op);return}
 if(a.op==='next'&&frontierDue(P,S.w,S.colonies.length)){guideQueued=0;openSpaceDecision();return}
 if(a.op==='tab'){tab=a.opts.v;render();guideQueued=0;return}
 if(['build','buy','mine'].includes(a.op)){
 selected=a.opts.i;dirty=true;watching=null
 }
 panel.scrollTop=0;padIndex=0
 Promise.resolve(send(a.op,{...a.opts,guided:true})).finally(()=>{if(guideQueued&&!guideRetry)guideRetry=setTimeout(()=>{guideRetry=0;drainGuide()},90)})
}
