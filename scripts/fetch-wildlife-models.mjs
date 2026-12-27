// Build-time only. No visitor requests third-party assets. Invalid or unavailable
// downloads retain the existing game art, rather than blocking a deployment.
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
const cdn='https://cdn.mint.gg/owned-artifacts/';
const sources={
 rabbit:{url:'https://grab3d.com/dl/low-poly-rabbit/low-poly-rabbit.glb',sha:'a1471c3992c1c0e4b17c6fd948142eac26753253f022135c5e177f666acc8115'},
 bear:{url:cdn+'45f568413c593e77a317f3b4103affa217dde859bcd56f6f868c1807276a1d4b',fallback:'https://grab3d.com/dl/low-poly-bear/low-poly-bear.glb',fallbackSha:'bcab69b5ec73a744f25e4c8a9654eef630dd2da779e56239dc7a464765f03f95'},
 cougar:{page:'https://mint.gg/free-3d-models/mountain-lion'},
 heron:{url:cdn+'f48ed2408719c4c3ddf53be0e4d2cdce72e5444efc2a6d4974c0e8fed44bd486'},
 fish:{url:cdn+'b020be23f78dccf6932c9e8c4f06141310d30c2db95519a7c182e9a4486a24a1'},
 termite:{url:cdn+'e879cb7b642d2e82dcc4797c8f8c3de67fa7b82e71ae6bab5de6815fe6933678'}
};
await fs.mkdir('src/models',{recursive:true});
const get=async url=>{const res=await fetch(url,{signal:AbortSignal.timeout(25000)});if(!res.ok)throw Error('HTTP '+res.status);return res};
async function download(url,sha){
 const res=await get(url);const buf=Buffer.from(await res.arrayBuffer());
 if(buf.length<20||buf.length>6*1024*1024||buf.toString('ascii',0,4)!=='glTF'||buf.readUInt32LE(4)!==2||buf.readUInt32LE(8)!==buf.length)throw Error('Invalid GLB');
 if(sha&&createHash('sha256').update(buf).digest('hex')!==sha)throw Error('Source checksum changed');
 return buf;
}
await Promise.all(Object.entries(sources).map(async ([type,s])=>{
 const path='src/models/'+type+'.glb';
 try{await fs.access(path);return}catch{}
 try{
  let url=s.url,sha=s.sha;
  if(s.page){const html=await (await get(s.page)).text();url=html.match(/https:\/\/cdn\.mint\.gg\/owned-artifacts\/[a-f0-9]{64}/)?.[0];if(!url)throw Error('Model URL not found')}
  let data;try{data=await download(url,sha)}catch(e){if(!s.fallback)throw e;data=await download(s.fallback,s.fallbackSha)}
  await fs.writeFile(path,data);console.log('Wildlife model installed',type,data.length,createHash('sha256').update(data).digest('hex'));
 }catch(e){console.warn('Wildlife model unavailable',type,e.message)}
}));
