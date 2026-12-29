let guidedSite=null
let advice,replaceKey='',replaceUntil=0,guide=true,guideQueued=0,guideRetry=0
let showJournalHistory=false
// One clear guided action at a time; the journal contains the detailed checklist.
function agenda(){
 if(unityStep())return ''
 advice=recommend({...S,selected:undefined})
 if(!advice)return ''
 let {label,op,opts,why}=advice,e=P.era
 if(guide&&S.w&&['map','surface'].includes(P.mode)){
  if(op==='soilStart')guidedSite=spawn[P.id]
  else if(['buy','build','mine','improve','renew','claim','earth','gather'].includes(op)&&validPlot(opts?.i))guidedSite=opts.i
 }
 const tip={
  soilStart:'Tap the gold button or RT to restore the soil.',
  buy:why||'Expand beside your grove to make room for projects.',
  stock:opts?.v==='fungus'?'Fungi break down litter to feed your soil.':opts?.v==='worm'?'Worms prepare the ground for trees.':why,
  part:'Finish all eight modules to launch.'
 }[op]||why
 let goals=S.w&&P.mode!=='flight'?milestones(P,S.w,S.colonies.length):[],done=goals.filter(x=>x[1]).length
 let phase=terrestrialPath(P)?'Homeworld · Stage '+(terrestrialTier(P)+1):'Era '+e+' · '+eras[e-1]
 let waiting=['wait','done'].includes(op)
 return '<section class="agenda next-step" aria-label="Next development step"><div class="step-meta"><small>'+phase+'</small>'+(goals.length?'<span>'+done+'/'+goals.length+'</span>':'')+'</div>'+
 (goals.length?'<progress max="'+goals.length+'" value="'+done+'" aria-label="Current goals completed"></progress>':'')+
 '<small class="step-kicker">'+(op==='done'?'Complete':waiting?'Waiting for':'Next step')+'</small>'+
 (waiting?'<h2 class="step-title">'+label+'</h2>':btn(label,'guide','','main'))+
 (tip?'<p class="step-note">'+tip+'</p>':'')+
 (guidedSite!=null?btn('Locate · '+sector(guidedSite),'focusGuide',guidedSite,'quiet'):'')+
 (tab==='Era'||P.mode==='flight'||!S.w||!counts(S.w,P.id).land&&P.mode==='surface'?'':btn('Goals & progress →','tab','Era','quiet'))+'</section>'
}
function techTree(){
 let goals=milestones(P,S.w,S.colonies.length),done=goals.filter(x=>x[1]).length
 let s=agenda()+'<small>Civilization · '+P.pop+' residents</small><h1>Progress</h1><p>'+done+' of '+goals.length+' goals complete</p>'
 if(terrestrialPath(P))s+='<h2>Homeworld development</h2><p>Completed regional stages: '+terrestrialTier(P)+'.</p>'+btn('Reconsider space exploration','spaceDecision')
 s+='<div class="goal-list">'+goals.map(([v,ok,label])=>'<div class="goal '+(ok?'complete':'pending')+'"><span aria-label="'+(ok?'Complete':'To do')+'">'+(ok?'✓':'○')+'</span>'+label+'</div>').join('')+'</div>'
 s+='<p>Health '+S.w.health+'% · '+P.bag.data+' data · '+S.colonies.length+' world'+(S.colonies.length===1?'':'s')+'</p>'
 const available=Object.entries(plans).filter(([,p])=>p[1]===P.era)
 if(available.length)s+='<h2>New this era</h2>'+available.map(([,a])=>'<p><b>'+a[0]+'</b> · '+a[3]+'</p>').join('')
 if(P.era<10)s+='<p>Next era reward · '+costText(grants[P.era])+'</p>'
 if(P.era===6)s+='<p>Complete the eight spacecraft modules at the dock (six stages each).</p>'
 if(P.era>1){
  s+=btn(showJournalHistory?'Hide previous eras':'Previous eras →','toggleJournal','','quiet')
  if(showJournalHistory)for(let j=P.era-1;j>=1;j--){
   s+='<div class="branch"><small>✓ Era '+j+'</small><h2>'+eras[j-1]+'</h2>'
   for(let [key,[name,era,cost,desc]] of Object.entries(plans))if(era===j)s+='<p><b>'+name+'</b> · '+costText(cost)+'<br>'+desc+'</p>'
   s+='</div>'
  }
 }
 return s+btn('← Develop','tab',P.mode==='surface'?'Explore':'Land','quiet')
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
 if(['build','buy','mine','improve'].includes(a.op)){
 selected=a.opts.i;dirty=true;watching=null
 }
 panel.scrollTop=0;padIndex=0
 Promise.resolve(send(a.op,{...a.opts,guided:true})).finally(()=>{if(guideQueued&&!guideRetry)guideRetry=setTimeout(()=>{guideRetry=0;drainGuide()},90)})
}
