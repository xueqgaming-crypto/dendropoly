// A habitat limits local capacity. Food limits specialist recruitment.
// Detritus accumulates when organisms die and is mineralized next day.
function foodWeb(w,n,drought){
 const b=w.life
 let litter=w.litter
 const update=(key,cap,loss=0)=>{
 let x=b[key]||0
 if(!x)return
 let change=.18*x*(1-x/Math.max(1,cap))
 let y=cap<1?x*.73:x+Math.max(-x*.28,change)-loss
 if(y<.55)y=0
 b[key]=clamp(y,0,99)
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
