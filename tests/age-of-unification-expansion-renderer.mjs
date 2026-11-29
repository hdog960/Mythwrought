// AU6 actual 60 original expansion meshes through existing shared renderer; mock GL, not shader execution.
import {speciesRegistry} from '../src/mobs/species.mjs';
import {APPROVED} from '../src/mobs/age-of-beasts/roster-contract.mjs';
import {buildPlainsModel} from '../src/mobs/age-of-beasts/plains-models.mjs';
import {buildDesertModel} from '../src/mobs/age-of-beasts/desert-models.mjs';
import {buildSnowModel} from '../src/mobs/age-of-beasts/snow-models.mjs';
import {buildForestModel} from '../src/mobs/age-of-beasts/forest-models.mjs';
import {buildAlpineModel} from '../src/mobs/age-of-beasts/alpine-models.mjs';
import {buildCaveModel} from '../src/mobs/age-of-beasts/cave-models.mjs';
import {createLiveMobRenderer} from '../src/mobs/live-render.mjs';
const builders={meadow:buildPlainsModel,desert:buildDesertModel,snow:buildSnowModel,forest:buildForestModel,alpine:buildAlpineModel,cave:buildCaveModel};
const models=Object.fromEntries(APPROVED.map(s=>[s.id,builders[s.biome](s.id)]));let checks=0;const ok=(v,m)=>{checks++;if(!v)throw Error(checks+': '+m)};
const calls=[];let seq=0;const gl={VERTEX_SHADER:1,FRAGMENT_SHADER:2,COMPILE_STATUS:3,LINK_STATUS:4,ARRAY_BUFFER:5,STATIC_DRAW:6,DYNAMIC_DRAW:7,FLOAT:8,TRIANGLES:9,createShader:()=>({i:++seq}),shaderSource(){},compileShader(){},getShaderParameter:()=>true,deleteShader(){},createProgram:()=>({i:++seq}),attachShader(){},linkProgram(){},getProgramParameter:()=>true,deleteProgram(){},getUniformLocation:(_p,n)=>n,createVertexArray:()=>({i:++seq}),createBuffer:()=>({i:++seq}),deleteVertexArray(){},deleteBuffer(){},bindVertexArray(){},bindBuffer(){},bufferData(){},enableVertexAttribArray(){},vertexAttribPointer(){},vertexAttribDivisor(){},useProgram(){},uniform3fv(){},uniform1f(){},isContextLost:()=>false,bufferSubData(){},drawArraysInstanced(_m,_f,count,n){calls.push({count,n})}};
const view={eye:[0,0,0],forward:[0,0,1],right:[1,0,0],up:[0,1,0],aspect:2,light:[1,1,1],fog:[0,0,0],time:1};const actor=id=>({species:{id},position:[0,0,1],velocity:[0,0,0],yaw:0,state:'idle',visual:''});
ok(Object.keys(models).length===60,"count");ok(speciesRegistry.length===40,"original roster");const def=createLiveMobRenderer(gl);ok(def.render([actor(APPROVED[0].id)],view).actors===0,"default denies expansion");def.dispose();
const r=createLiveMobRenderer(gl,{candidateModels:models});for(const s of APPROVED){const out=r.render([actor(s.id)],view);ok(out.actors===1,"draw "+s.id);ok(calls.at(-1).count===models[s.id].length/7,"mesh "+s.id);ok(r.stats().models<=12,"cache");}ok(r.render([...APPROVED.slice(0,10).map(s=>actor(s.id)),actor("cow")],view).actors===8,"draw budget");ok(r.render([actor("cow"),actor(APPROVED[0].id)],view).actors===2,"mixed legacy");r.dispose();ok(r.stats().models===0,"dispose");
let denied=false;try{createLiveMobRenderer(gl,{candidateModels:{fake:models[APPROVED[0].id]}})}catch{denied=true}ok(denied,"unknown id");denied=false;try{createLiveMobRenderer(gl,{dungeonModels:{[APPROVED[0].id]:models[APPROVED[0].id]}})}catch{denied=true}ok(denied,"cross namespace");console.log('AU6 expansion renderer assertions:',checks);
