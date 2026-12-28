// A habitat limits local capacity. Food limits specialist recruitment.
// Detritus accumulates when organisms die and is mineralized next day.
function foodWeb(w,n,drought){
 const b=w.life
 let litter=w.litter
 const update=(key,cap,loss=0)=>{
 let x=b[key]||0
 if(!x)return
 let change=.10*x*(1-x/Math.max(1,cap))
 let y=cap<1?x*.73:x+Math.max(-x*.09,change)-loss
 if(y<.55)y=0
 b[key]=clamp(y,0,5000)
 litter+=Math.max(0,x-b[key])*.32
 }
 let recycle=Math.min(litter,(b.fungus+b.worm)*.10)
 litter-=recycle
 update('fungus',Math.min(25,litter*2+n.grove*4))
 update('worm',b.fungus*1.35)
 update('oak',Math.min(42*n.grove,w.soil*.55,b.worm*5),b.deer*.085)
 update('clover',Math.min(34*n.bloom,w.soil*.5,b.worm*5)+Number(n.bloom>0)*b.bee*.6,b.rabbit*.08)
 update('bee',b.clover*.65)
 update('deer',b.oak*.59,b.cougar*.23)
 update('cougar',Math.min(6*n.den,b.deer*.32))
 update('bear',Math.min(n.grove*3,b.oak*.17+b.fish*.08))
 if(b.bear>=1){if(b.fish>6)b.fish-=Math.min(.15,b.bear*.024);if(b.oak>4)b.oak-=b.bear*.028;litter+=b.bear*.09;w.soil=Math.min(100,w.soil+b.bear*.035)}
 update('rabbit',b.clover*.73,b.cat*.25)
 update('cat',Math.min(7*n.den,b.rabbit*.32))
 update('algae',Math.min(n.pool*42,(w.soil+15)*.62,b.worm*6),b.flea*.08)
 update('flea',b.algae*.75,b.fish*.11)
 update('fish',Math.min(b.flea*.68,w.clean*.28),b.heron*.19)
 update('heron',Math.min(6*n.pool,b.fish*.48))
 w.litter=clamp(litter+.24*n.grove+.08*b.oak+.07*b.clover+.2*n.bloom+.05*b.algae,0,60)
 w.herd=b.deer;w.cats=b.cat;w.bees=b.bee
 w.clean=clamp(w.clean+n.pool*1.3+n.sun-.65*n.mill+.03*b.flea-.04*b.algae-(drought?5:.28),0,100)
 w.soil=clamp(w.soil+recycle*.68+.05*b.clover+n.nexus*3-.05*b.deer-.13*w.weeds-(drought?2:0),0,100)
 let diversity=Object.values(b).filter(x=>x>=1).length
 w.health=Math.round((w.soil+w.clean+Math.min(100,22+6*diversity+2*n.trail-w.weeds))/3)
}

// Remove dead/legacy high-density tracks as soon as a save is read, not just
// when a migration tick happens. Keep the population, buildings and items.
function trimAnimalTracks(w){
 let changed=false
 for(const [type,groups] of Object.entries(w.migration||{})){
  const limit=animalSpawnCount(w.life[type])
  for(const j of Object.keys(groups))if(+j>=limit){delete groups[j];changed=true}
 }
 for(const key of Object.keys(w.moves||{})){
  const wild=/^wild(\d+)$/.exec(key),animal=/^([a-z]+)(\d+)$/.exec(key)
  if(wild?!wildVisitorEnabled(+wild[1]):animal&&Object.hasOwn(web,animal[1])&&+animal[2]>=animalSpawnCount(w.life[animal[1]])){delete w.moves[key];changed=true}
 }
 return changed
}
 // Persistent dispersal groups represent growing populations without allocating a model for every animal.
function disperseWildlife(w,k,day,at){
 const species=['worm','bee','flea','rabbit','deer','fish','heron','cat','cougar','bear']
 w.wildGrowth??={};w.migration??={}
 const tiles={...w.wildGrowth,...w.marks,...w.tiles}
 for(let type of species){
 let count=animalSpawnCount(w.life[type]),hab=web[type][1],groups=w.migration[type]??={}
 w.migration[type]=groups
 let sites=Object.keys(tiles).map(Number).filter(i=>tiles[i].kind===hab||type==='worm'&&tiles[i].kind==='grove')
 let release=w.releases?.[type]
 for(let j=0;j<count;j++){
 let m=w.moves?.[type+j],old=groups[j],seed=j*997+species.indexOf(type)*1919+k*173
 if(m&&(!old||m.at>(old.releaseAt||0))){old={x:m.x,z:m.z,releaseAt:m.at,born:m.born}}
 if(!old){let i=sites.includes(release)?release:sites[j%sites.length];if(i==null)continue;old={x:tx(i)+.5,z:tz(i)+.5}}
 if(old.born&&at<old.born+2000){groups[j]={...old,fromX:old.x,fromZ:old.z,at,releaseAt:old.releaseAt||0};continue}
 let x=old.x,z=old.z,angle=old.angle??rand(seed)*Math.PI*2
 let speed=({worm:.12,flea:.14,fish:.32,rabbit:.65,deer:.82,bear:.64,cat:.72,cougar:.85,bee:1.25,heron:1.1})[type]
 let next=null
 for(let a=0;a<12&&!next;a++){
 let heading=angle+(rand(seed+day*79+a*73)-.5)*1.2+a*2.399
 let dx=Math.cos(heading)*speed,dz=Math.sin(heading)*speed
 let X=x+dx,Z=z+dz,ok=true
 for(let q=1;q<=5;q++){let xx=x+dx*q/5,zz=z+dz*q/5;if(!acceptsAnimal(type,xx,zz,k,tiles)){ok=false;break}}
 if(ok)next={x:X,z:Z,angle:heading}
 }
 next??={x,z,angle:angle+2.4}
 groups[j]={...next,fromX:x,fromZ:z,at,releaseAt:old.releaseAt||0,born:old.born}
 // Wildlife can traverse untouched terrain, but it must not develop it. Existing
 // natural patches remain intact; only a direct player action can make a new habitat.
 }
 for(let j of Object.keys(groups))if(+j>=count)delete groups[j]
 }
 trimAnimalTracks(w)
}
