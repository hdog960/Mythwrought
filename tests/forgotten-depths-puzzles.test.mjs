import test from 'node:test';
import assert from 'node:assert/strict';
import {candidateForRegion} from '../src/forgotten-depths/foundation.mjs';
import {buildGraph,graphStateBinding} from '../src/forgotten-depths/graph.mjs';
import {buildDungeonGeometry} from '../src/forgotten-depths/geometry.mjs';
import {furnishDungeon} from '../src/forgotten-depths/interior.mjs';
import {puzzleCatalog,initialPuzzleState,applyPuzzle} from '../src/forgotten-depths/puzzles.mjs';
import {validateDungeonState} from '../src/forgotten-depths/state.mjs';
function check(v,msg){if(!v)throw Error(msg);}
function puzzleExercise(m,spec){
 let state=m.initialPuzzleState(spec);const clear=()=>0,interact=i=>({type:"interact",station:spec.stations[i].id,expectedRevision:state.revision,body:spec.stations[i].cell.map((v,j)=>v+(j===1?0:.5))});
 check(m.applyPuzzle(spec,state,{...interact(0),expectedRevision:-1},clear).state===state,"stale");
 if(spec.kind==="weighted-pedestals"){const body=[spec.stations[1].cell[0]+.5,spec.stations[1].cell[1],spec.stations[0].cell[2]+.5];const get=(...p)=>spec.target.slice(0,2).some(i=>spec.stations[i].cell.every((v,j)=>v===p[j]))?3:0;check(m.applyPuzzle(spec,state,{type:"inspect-weights",expectedRevision:0,body},()=>undefined).state===state,"unknown weights");check(m.applyPuzzle(spec,state,{type:"inspect-weights",expectedRevision:0,body},clear).state===state,"wrong weights");check(m.applyPuzzle(spec,state,{type:"inspect-weights",expectedRevision:0,body:[0,999,0]},get).state===state,"remote weights");state=m.applyPuzzle(spec,state,{type:"inspect-weights",expectedRevision:0,body},get).state;}
 else{check(m.applyPuzzle(spec,state,{...interact(0),body:[0,999,0]},clear).state===state,"distance");check(m.applyPuzzle(spec,state,interact(0),()=>3).state===state,"obstruction");if(spec.kind==="rune-sequence"){state=m.applyPuzzle(spec,state,interact((spec.target[0]+1)%4),clear).state;check(state.step===0,"wrong rune");for(const i of spec.target)state=m.applyPuzzle(spec,state,interact(i),clear).state;}else{for(let i=0;i<4&&!state.solved;i++)for(let k=0;k<spec.target[i]&&!state.solved;k++)state=m.applyPuzzle(spec,state,interact(i),clear).state;}}
 check(state.solved,"puzzle solution "+spec.kind);check(m.applyPuzzle(spec,state,{type:"inspect-weights",expectedRevision:state.revision},clear).state===state,"repeat solve");return true;
}
test('generated puzzles solve through physical stations, reject stale and repeated interactions, and bind stable state IDs',()=>{const m={initialPuzzleState,applyPuzzle},families=new Set();for(let seed=-4;seed<=4;seed++)for(let rx=-3;rx<=3;rx++)for(let rz=-3;rz<=3;rz++){const c=candidateForRegion(seed,rx,rz);if(!c)continue;const g=buildGraph(c),b=buildDungeonGeometry(c,g),f=furnishDungeon(b),binding=graphStateBinding(g,{profile:'fixture',sourceVersion:'fd-v3'});for(const p of puzzleCatalog(b,f)){assert.ok(puzzleExercise(m,p));assert.ok(binding.catalog.solvedPuzzles.has(p.id));families.add(p.kind);}const empty={schema:1,...binding.identity,...Object.fromEntries(Object.keys(binding.catalog).map(k=>[k,[]]))};for(const k of ['profile','sourceVersion','dungeonId','layoutDigest'])assert.throws(()=>validateDungeonState({...empty,[k]:123},{...binding.identity,[k]:123},binding.catalog));}assert.equal(families.size,3);});
