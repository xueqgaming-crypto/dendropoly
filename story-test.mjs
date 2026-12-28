import assert from 'node:assert/strict'
import fs from 'node:fs'
import {DB} from './local.mjs'
const worker=(await import('./worker/index.js')).default
const source=['world','ecology','guardian','sim','story','council','heritage','foundry'].map(f=>fs.readFileSync('src/'+f+'.js','utf8')).join('\n')
const api=new Function(source+'\nreturn {storyChapters,storyTotal,storyPosition,storyRecommendation,counts,seed:v=>valleySeed=v}')()
let now=Date.now()
Date.now=()=>now
const request=async data=>await (await worker.fetch(new Request('http://localhost/play',{method:'POST',body:JSON.stringify(data)}),{DB})).json()
const sandbox=await request({op:'join',seed:Number(process.env.STORY_SEED)||42})
assert(sandbox.p&&!sandbox.p.story)
const story=await request({op:'join',seed:Number(process.env.STORY_SEED)||42,story:true})
assert(story.p.story)
assert.notEqual(story.code,sandbox.code)
assert.equal(story.p.story.index,0)
const noConvert=await request({op:'join',code:sandbox.code,key:sandbox.p.key,story:true})
assert(!noConvert.p.story)
const noGuest=await request({op:'join',code:story.code})
assert.match(noGuest.error,/solo/)
api.seed(story.seed)
let state=story
let lastQuest=''
const send=async(op,opts={})=>{
 const before=state
 const next=await request({op,code:state.code,key:state.p.key,seq:state.p.seq,...opts})
 assert(next.p,JSON.stringify(next))
 state=next
 return {before,next}
}
const blocked=await send('next')
assert.match(blocked.next.error,/Complete the story/)
assert.equal(state.p.story.index,0)
let tries=0,joins=0,history=[]
while(!state.p.story.finished&&tries++<140){
 const prev=state.p.story.index,q=api.storyPosition(state.p)
 const quest=api.storyRecommendation({...state,selected:undefined})
 if(quest.op==='wait'){
  now+=5000
  await send('sync')
  continue
 }
 assert(quest.op!=='done',q.chapter.title)
 const {next}=await send(quest.op,{...quest.opts,guided:true})
 assert(!next.error,q.chapter.title+': '+quest.label+' · '+next.error)
 history.push(quest.op)
 lastQuest=quest.label
 if(state.p.story.index!==prev&&state.p.story.index%3===0){
  const checkpoint=state.p.story.index,bag=state.p.bag,xp=state.p.xp,era=state.p.era
  state=await request({op:'join',code:state.code,key:state.p.key})
  assert.equal(state.p.story.index,checkpoint)
  assert.deepEqual(state.p.bag,bag,'rejoin must not award chapter twice')
  assert.equal(state.p.xp,xp)
  assert.equal(state.p.era,era)
  joins++
 }
 now+=Number(process.env.STORY_STEP_MS)||200
}
assert(state.p.story.finished,'Last quest: '+lastQuest+' at '+state.p.story.index+'/'+api.storyTotal)
assert.equal(state.p.story.index,api.storyTotal)
assert.equal(state.p.story.title,'Keeper of the Living Valley')
const menu=fs.readFileSync('src/menu.js','utf8')
assert(menu.includes('Math.min(storyChapters.length,storyPosition(data.p).j+1)')&&menu.includes('Story complete'))
assert(fs.readFileSync('src/ui.js','utf8').includes('quality=.7;reduce=true;resize()'))
assert(/quality\*canvasResolution/.test(fs.readFileSync('src/render.js','utf8')))
assert(/quality\*resolution/.test(fs.readFileSync('src/valley.js','utf8')))
assert.equal(state.p.era,6)
assert(state.p.genesis&&state.p.story.offered&&state.p.story.restored)
assert(Object.keys(state.p.scans).length)
const buildings=api.counts(state.w,state.p.id)
for(const v of ['pool','home','grove','bloom','lab','sun','mill','tower','port','trail'])assert(buildings[v]>0,v)
assert(joins>=4)
now=state.now;let lastBag=state.p.bag
state=await request({op:'join',code:state.code,key:state.p.key})
assert(state.p.story.finished)
assert.deepEqual(state.p.bag,lastBag)
const untouched=await request({op:'join',code:sandbox.code,key:sandbox.p.key})
assert(!untouched.p.story&&untouched.p.era===1&&Object.keys(untouched.w.tiles).length===0)
console.log('Completed all',api.storyChapters.length,'chapters and',api.storyTotal,'real objectives using',history.length,'gameplay actions;',joins,'save/rejoin checkpoints; original sandbox unchanged.')
