import test from 'node:test';
import assert from 'node:assert/strict';
import {candidateForRegion} from '../src/forgotten-depths/foundation.mjs';
import {buildGraph} from '../src/forgotten-depths/graph.mjs';
import {buildDungeonGeometry} from '../src/forgotten-depths/geometry.mjs';
import {furnishDungeon} from '../src/forgotten-depths/interior.mjs';
function qualify(m,c,report,forms){
 const g=m.buildGraph(c),b=m.buildDungeonGeometry(c,g),old=m.furnishDungeon(b,{architectureVersion:5}),f=m.furnishDungeon(b,{architectureVersion:6}),v=old.view(),n=f.view(),seen=new Set(),edges=new Map(b.corridors.map(e=>[e.id,e]));
 const ck=(x,msg)=>{if(!x)throw Error(msg)};
 for(const field of ["gates","structures","templates","pits","walkways","falseFloors","ambushes","reliefs"])ck(JSON.stringify(old[field])===JSON.stringify(f[field]),"catalog "+field);
 ck(old.vaults.length===0&&m.furnishDungeon(b).vaults.length===0,"historical");
 for(const vault of f.vaults){
  const e=edges.get(vault.edgeId);ck(e&&e.kind!=="hidden","edge");forms.add(vault.form);report.vaults++;
  for(const {cell:p,material} of vault.cells){
   const k=p.join(",");ck(!seen.has(k),"duplicate");seen.add(k);
   ck(v.cell(...p)===2&&n.cell(...p)===1&&n.materialAt(...p)===material&&n.edit(...p,"mine")==="delegate","physical");
   ck(n.cell(p[0],p[1]+1,p[2])===1,"roof");
   for(let dy=1;dy<=3;dy++)ck(n.cell(p[0],p[1]-dy,p[2])===2,"standing clearance");
   report.cells++;
  }
 }
 for(const e of b.corridors){for(let x=e.inner.x0;x<=e.inner.x1;x++)for(let z=e.inner.z0;z<=e.inner.z1;z++)for(let y=e.inner.y0;y<e.inner.y1;y++){
 ck(v.cell(x,y,z)===n.cell(x,y,z),"lower corridor changed");report.clearance++;
 }}
 const gates=f.gates.map(g=>g.id),open=f.view(gates);for(const gate of f.gates)for(const p of gate.cells){ck(n.cell(...p)===1&&open.cell(...p)===2,"gate");report.gates++;}
 report.layouts++;
}
test('versioned corridor vaults attach to original roof and preserve lower passage and gate geometry',()=>{
const m={buildGraph,buildDungeonGeometry,furnishDungeon},report={layouts:0,vaults:0,cells:0,clearance:0,gates:0},forms=new Set();
for(let seed=-4;seed<=4;seed++)for(let rx=-3;rx<=3;rx++)for(let rz=-3;rz<=3;rz++){const c=candidateForRegion(seed,rx,rz);if(c)qualify(m,c,report,forms)}
assert.deepEqual(report,{"layouts":83,"vaults":10165,"cells":97251,"clearance":3077370,"gates":13521});assert.equal(forms.size,8);
});