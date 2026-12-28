import fs from 'node:fs'
let yuzuEngine=''
try {
 const {buildSync}=await import('esbuild')
 yuzuEngine=buildSync({entryPoints:['src/yuzu-import.mjs'],bundle:true,format:'esm',platform:'browser',target:'es2020',minify:true,write:false,alias:{three:'three-yuzu'},legalComments:'inline'}).outputFiles[0].text
} catch(e) {
 if(process.env.NODE_ENV==='production')throw e
 console.warn('Imported Yuzu engine not built:',e.message)
}
let read=x=>fs.readFileSync('src/'+x,'utf8')
let js=['world','ecology','guardian','sim','story','council','pilot','watch','progress','heritage','foundry','avenues','settlement','coasts','orbit','render','roam','building','valley','fauna','wildlife','yuzu-volume','miso','atmosphere','pad','field','animals','waypoint','survey','guide','menu','season','ui'].map(x=>read(x+'.js')).join('\n')
let page=read('page.html').replace('</style>',()=>read('menu.css')+'</style>').replace('/*GAME*/',()=>js)
fs.writeFileSync('worker/index.js',[read('world.js'),read('ecology.js'),read('guardian.js'),read('sim.js'),read('story.js'),read('server.js'),'const crewArt='+JSON.stringify(Object.fromEntries(['nerea','woodland','workers'].map(n=>['/'+n,fs.readFileSync('src/'+n+'.webp').toString('base64')]))),'const yuzuEngine='+JSON.stringify(yuzuEngine),read('yuzu-poses.js'),'const page='+JSON.stringify(page),'const brandIcon='+JSON.stringify(fs.existsSync('src/icon.png')?fs.readFileSync('src/icon.png').toString('base64'):'') ,'const catSheet="'+fs.readFileSync('src/miso.webp').toString('base64')+'"','const torchSound='+JSON.stringify(fs.readFileSync('src/torch.mp3').toString('base64')),'const thunder="'+fs.readFileSync('src/thunder.mp3').toString('base64')+'"','const song="'+fs.readFileSync('src/air.mp3').toString('base64')+'"'].join('\n'))
