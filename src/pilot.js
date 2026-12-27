// Only the offline simulation automatically confirms discovery dialogs.
function pilotAction(input){
 const a=recommend(input)
 if(a.op==="ecologyPrompt")return {...a,op:"ecologyWitness"}
 if(a.op==="genesisPrompt")return {...a,op:"genesis"}
 if(a.op==="next"&&frontierDue(input.p,input.w,input.colonies.length))return {...a,op:"spaceChoice",opts:{v:"accepted"}}
 return a
}
// A private instance of the production rules. No request, saved key or server clock.
function newPilot(){
 let p=player(0,''),s={day:1,players:[p],worlds:{0:{...habitat(),bareStart:true}}},last=0,won=false,total=0
 awaken(s.worlds[0],1,0)
 return function turn(){
 let input={p,w:s.worlds[p.k],day:s.day,colonies:Object.keys(s.worlds).map(Number)}
 let a=pilotAction(input)
 if(won&&p.mode==='map')a=input.colonies.length===32?{op:'done',label:'All 32 worlds settled'}:p.bag.power<5||p.bag.wood<8?{op:'wait',label:'Refueling'}:{op:'fly',label:'Launch the next expedition'}
 if(a.op==='done')won=true
 else {
 if(a.op!=='wait')act(s,p,{op:a.op,...a.opts},s.day*5000)
 if(s.worlds[p.k])awaken(s.worlds[p.k],s.day,p.k)
 advance(s,1)
 }
 if(s.worlds[p.k])last=p.k
 let colonies=Object.keys(s.worlds).map(Number)
 if(a.op==='settle')total++
 let frame={p:{...p,k:last,mode:'map'},w:s.worlds[last],day:s.day,colonies,crew:[{id:0,k:last}],a,phase:p.mode,location:p.mode==='flight'?planet(p.dest).name:planet(p.k).name,won,
 sites:Object.values(s.worlds).reduce((n,w)=>n+Object.keys(w.tiles).length,0)}
 return structuredClone(frame)
 }
}
