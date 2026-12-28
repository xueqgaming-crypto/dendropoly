// The Last Green Signal: an opt-in campaign on the actual Dendropoly
// simulation. The same small manifest runs on server and client: no fake
// quest buttons, new terrain, art, or per-frame quest polling.
const storyChapters=[
 {title:'The Silent Valley',speaker:'Hikaru Aoi · NEREA',scope:'One parcel',era:1,
  dialogue:'The research station has gone quiet. All that remains is a dry valley, a faint signal, and an orange cat watching the horizon. Follow Yuzu to our first patch of earth.',
  goals:[['soil','Restore the first soil parcel'],['build:grove','Plant Yuzu’s native grove']],
  reward:{wood:12,seed:8,food:8,water:4}},
 {title:'The Memory of Soil',speaker:'Dr. Kiyomi Morisawa · Botanist',scope:'Woodland',era:1,
  dialogue:'Life begins beneath our feet. Yuzu has found an old root system. Rebuild its tiny community and the forest will remember how to grow.',
  goals:[['life:fungus','Establish turkey tail fungus'],['life:worm','Introduce earthworms'],['life:oak','Establish willow oak']],
  reward:{wood:12,seed:8,food:10,water:6}},
 {title:'The Return of Footsteps',speaker:'Hikaru Aoi · NEREA',scope:'Habitat network',era:1,
  dialogue:'The roots have taken hold. Let us leave an open meadow beside the trees. When the first rabbits return, the valley will no longer be silent.',
  goals:[['build:bloom','Build the flower meadow'],['life:clover','Plant white clover'],['life:rabbit','Bring back the cottontails']],
  reward:{wood:14,food:10,seed:10,water:8,ore:6}},
 {title:'Yuzu’s Promise',speaker:'Yuzu · Valley guardian',scope:'Watershed',era:2,
  dialogue:'Yuzu leads you to an empty, sun-warmed river bend. A wetland can hold the rains. Leave an offering at the grove and trust your guardian to carry the promise onward.',
  goals:[['build:pool','Build the reed wetland'],['life:algae','Introduce green algae'],['wish','Offer a spring blessing to Yuzu']],
  reward:{wood:18,ore:10,food:12,water:10,seed:6}},
 {title:'Camp NEREA',speaker:'Mina Shirasaki · Field researcher',scope:'Settlement',era:3,
  dialogue:'Our station has picked up your restored habitats. We can come home, but only if the wildlife is connected and the team has a place to live and study.',
  goals:[['build:trail','Connect habitats with a wildlife corridor'],['build:home','Build canopy homes'],['genesis','Welcome the first inhabitants'],['build:lab','Establish a NEREA field lab']],
  reward:{wood:20,ore:15,water:12,food:12,data:8}},
 {title:'Power in Harmony',speaker:'Mina Shirasaki · Field researcher',scope:'Local infrastructure',era:4,
  dialogue:'The station’s instruments are listening again. Instead of stripping the valley for energy, harness its clean water and algae. Then restore the watershed as a pledge to protect it.',
  goals:[['build:sun','Construct an algae reactor'],['restore','Restore the watershed']],
  reward:{wood:18,ore:15,power:12,alloy:6,water:8}},
 {title:'Call Across the Hills',speaker:'Hikaru Aoi · NEREA',scope:'Regional research',era:5,
  dialogue:'The signal is not a distress call anymore. It is a pattern from beyond the hills. Build the forge and spire, then leave the map and take a real field reading to confirm it.',
  goals:[['build:mill','Construct the solar forge'],['build:tower','Construct the neural spire'],['scan','Walk to the station and scan the valley']],
  reward:{alloy:10,tech:5,power:10,data:8,wood:14,food:6}},
 {title:'The Light Beyond',speaker:'Dr. Kiyomi Morisawa · NEREA',scope:'Planetary frontier',era:6,
  dialogue:'The readings prove that the valley can live in balance. Build a dock to carry its knowledge to other worlds. Yuzu stays to watch over the home you restored.',
  goals:[['build:port','Build the orbital research dock']],
  reward:{alloy:12,tech:4,power:12,wood:20,data:10}}
]
const storyTotal=storyChapters.reduce((n,c)=>n+c.goals.length,0)
function storyActive(p){return !!p?.story&&!p.story.finished}
function storyPosition(p){
 let index=clamp(Number.isInteger(p?.story?.index)?p.story.index:0,0,storyTotal),start=0
 for(let j=0;j<storyChapters.length;j++){
  let chapter=storyChapters[j],step=index-start
  if(step<chapter.goals.length)return {chapter,j,step,index,start,goal:chapter.goals[step]}
  start+=chapter.goals.length
 }
 return {chapter:storyChapters.at(-1),j:storyChapters.length,step:0,index,start,goal:null}
}
function storySatisfied(p,w,key){
 const [kind,v]=key.split(':'),c=counts(w,p.id)
 if(kind==='soil')return !!p.ecoRestored&&c.land>0
 if(kind==='build')return c[v]>0
 if(kind==='life')return (w.life[v]||0)>=1
 if(kind==='wish')return !!p.story.offered
 if(kind==='genesis')return !!p.genesis
 if(kind==='restore')return !!p.story.restored
 if(kind==='scan')return Object.values(p.scans||{}).some(Boolean)
 return false
}
// Only called following a validated real-world action, or during authoritative
// sync. Existing revision compare-and-swap makes chapter grants exactly-once.
function progressStory(s,p,a){
 if(!storyActive(p)||p.k!==0)return false
 let w=s.worlds[0],changed=false
 if(!w)return false
 if(a?.op==='wish'&&!p.story.offered){p.story.offered=true;changed=true}
 if(a?.op==='restore'&&!p.story.restored){p.story.restored=true;changed=true}
 if(p.story.index==null){p.story.index=0;changed=true}
 for(let q=storyPosition(p);q.goal&&storySatisfied(p,w,q.goal[0]);q=storyPosition(p)){
  p.story.index++;p.story.lastDay=s.day;p.xp=(p.xp||0)+1;changed=true
  if(q.step===q.chapter.goals.length-1){
   credit(p,q.chapter.reward);p.coins=Math.min(500,p.coins+5)
   const next=storyChapters[q.j+1]
   if(next){
    // Campaign chapters unlock the same construction tools as the normal
    // eras, without requiring dozens of extra parcels or idle research.
    p.era=Math.max(p.era,next.era)
    if(next.era===6)p.spaceChoice='accepted'
   }else{
    p.story.finished=true;p.story.finishedDay=s.day;p.story.title='Keeper of the Living Valley'
   }
  }
 }
 return changed
}
function storyRecommendation(state){
 const {p,w,day}=state,q=storyPosition(p)
 const step=(label,op,opts={},why='')=>({label,op,opts,why}),wait=label=>step(label,'wait')
 if(!q.goal)return step('Explore the world','done')
 if(p.k!==0||p.mode==='flight')return wait('Return to the home valley to continue your story')
 if(w.singularity&&!w.singularity.done)return wait('The valley is collapsing · resolve the anomaly first')
 const [kind,v]=q.goal[0].split(':')
 const ask=opts=>recommend({...state,selected:undefined,storyBypass:true,...opts})
 const supply=cost=>ask({projectCost:cost})
 const own=Object.keys(w.tiles).map(Number).filter(i=>w.tiles[i].id===p.id)
 const build=v=>ask({project:v})
 const life=v=>{
  let [name,hab,deps,n,r]=web[v]
  if(hab&&!Object.values(w.tiles).some(t=>t.kind===hab))return build(hab)
  for(let d of deps)if(w.life[d]<3)return life(d)
  if(missing(w,v))return p.coins>=4?step('Restore watershed · 4 credits','restore'):wait('Gather supplies and restore habitat')
  if(w.life[v]>=1&&w.life[v]<3)return supply({food:2})||step('Reinforce '+name,'nursery',{v})
  return supply({[r]:n})||step('Introduce '+name,'stock',{v},n+' '+r)
 }
 if(kind==='soil')return step('Enrich the barren soil','soilStart')
 if(kind==='build')return build(v)
 if(kind==='life')return life(v)
 if(kind==='wish'){
  if(w.miso?.request)return wait('Yuzu is carrying an offering · wait for the next blessing')
  const i=own.find(i=>w.tiles[i].kind==='grove')??own[0]
  return supply({food:3})||step('Offer Yuzu a spring blessing','wish',{i,v:'spring'},'3 food')
 }
 if(kind==='genesis'){
  if(w.life.oak<1)return life('oak')
  if(w.life.rabbit<1)return life('rabbit')
  if(w.soil<35)return p.coins>=4?step('Restore soil first','restore'):wait('Saving 4 credits for restoration')
  return step('Welcome the first inhabitants','genesis')
 }
 if(kind==='restore')return p.coins>=4?step('Restore the watershed · 4 credits','restore'):wait('Saving 4 credits for restoration')
 if(kind==='scan'){
  if(p.mode==='map'){
   const i=own.find(i=>w.tiles[i].kind==='lab')??own[0]
   return step('Walk to the field station','walk',{i})
  }
  return step('Record a field reading','scan')
 }
 return wait('Review the journal')
}
