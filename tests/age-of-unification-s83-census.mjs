import assert from 'node:assert/strict';
import fs from 'node:fs';
import {BIOMES} from '../aw-source/src/aetherwilds/provider.mjs';
import {ALL_AW_120} from '../aw-source/src/aetherwilds/native-batch-ten.mjs';
import {nativeModel17} from '../aw-source/src/aetherwilds/native-admission-seventeen.mjs';
import {SYMBOLS,CANDIDATE_MATERIALS} from '../aw-source/src/aetherwilds/material-port.mjs';
import {ACQUISITION16,auditHarvest16} from '../aw-source/src/aetherwilds/harvest-sixteen.mjs';
import {puzzle22,puzzleStart22,puzzleStep22} from '../aw-source/src/aetherwilds/puzzles-twentytwo.mjs';
let assertions=0;const eq=(a,b)=>{assertions++;assert.deepEqual(a,b);};
const biomeCounts=BIOMES.map(b=>({biome:b,passive:ALL_AW_120.filter(d=>d.biome===b&&d.hostile===false).length,hostile:ALL_AW_120.filter(d=>d.biome===b&&d.hostile===true).length}));
eq(BIOMES.length,6);eq(ALL_AW_120.length,120);eq(new Set(ALL_AW_120.map(d=>d.id)).size,120);
let bodyBoxes=0;
for(const d of ALL_AW_120){const m=nativeModel17(d.id);eq(!!m,true);eq(m.id,d.id);eq(m.biome,d.biome);eq(m.hostile,d.hostile);eq(m.body.every(p=>[p.x,p.y,p.z,p.w,p.h,p.d].every(Number.isFinite)&&p.w>0&&p.h>0&&p.d>0),true);bodyBoxes+=m.body.length;}
for(const b of biomeCounts){eq(b.passive,10);eq(b.hostile,10);}
const unique=new Set(SYMBOLS),solid=new Set(CANDIDATE_MATERIALS.map(m=>m.id)),nonSolid=SYMBOLS.filter(s=>s!=='aw:air'&&!solid.has(s));
eq(SYMBOLS[0],'aw:air');eq(CANDIDATE_MATERIALS.every(m=>m.solid===true&&unique.has(m.id)&&m.palette.every(c=>/^#[0-9a-f]{6}$/i.test(c))),true);
const harvest=auditHarvest16();eq(harvest.total,ACQUISITION16.length);eq(harvest.uniqueSources,new Set(ACQUISITION16.map(v=>v.source)).size);eq(harvest.qualifiedActual,0);
// Exact original root-memory state machine, all legal branches up to six inputs.
// Each original accepted action increments revision even when wrong/reset.
const p=puzzle22(1),start=puzzleStart22(1,64);eq(p.goal,[1,2,0]);eq(start.progress,0);
const bridge=fs.readFileSync(new URL('../src/age-of-integration/aetherwilds-restorable-progression.mjs',import.meta.url),'utf8');
const controller=fs.readFileSync(new URL('../src/age-of-integration/restorable-folded-controller.mjs',import.meta.url),'utf8');
eq(bridge.includes('history.length>18'),true);eq(controller.includes('restored.revision>revision+18'),true);
const mandatoryGeometry=3+8+4,capacity=18,finished={},unfinished={},wrong={},examples={};let transitions=0,resets=0,wrongAtPositive=0;
function walk(state,seq){if(state.complete){const k=seq.length;finished[k]=(finished[k]??0)+1;examples[k]??=seq.join(',');return;}if(seq.length===6){unfinished[6]=(unfinished[6]??0)+1;return;}
 for(let i=0;i<3;i++){const marker=p.markers[i],correct=i===p.goal[state.progress],next=puzzleStep22(1,state,{expectedRevision:state.revision,dimension:'aetherwilds_v1',room:p.room,resident:true,pending:false,marker:marker.id,position:marker.position,observedMaterial:p.material,action:'recall',cueObserved:true});eq(!!next,true);eq(next.revision,state.revision+1);eq(next.progress,correct?state.progress+1:0);eq(next.complete,correct&&state.progress===2);transitions++;if(!correct){resets++;if(state.progress>0)wrongAtPositive++;}walk(next,[...seq,i]);}}
walk(start,[]);eq(finished[3],1);eq(examples[3],'1,2,0');eq(mandatoryGeometry+3,capacity);eq(Object.keys(finished).filter(n=>Number(n)>3).length,3);
for(const n of Object.keys(finished))wrong[n]={completionSequences:finished[n],receipts:mandatoryGeometry+Number(n),fits:mandatoryGeometry+Number(n)<=capacity};
console.log('S83 AW census and recall',JSON.stringify({assertions,biomeCounts,bodyBoxes,symbolRows:SYMBOLS.length,uniqueSymbols:unique.size,duplicateSymbols:SYMBOLS.length-unique.size,solidRows:CANDIDATE_MATERIALS.length,uniqueSolids:solid.size,nonSolidRows:nonSolid.length,uniqueNonSolids:new Set(nonSolid).size,harvest,transitions,resets,wrongAtPositive,finished,unfinished,examples,receiptBudget:wrong,capacity,mandatoryGeometry}));
