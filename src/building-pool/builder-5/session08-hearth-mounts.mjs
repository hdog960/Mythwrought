// Same-ID repair of two unsupported source-authored Pack4 hearths. Exclusive Builder5.
import {SPECS,getBuilder5Session07Houses} from './session07-houses.mjs';
import {compileM2ArchitecturalSpec} from '../roadmap-1a/m2-originals.mjs';
export const HEARTH_MOUNTS=Object.freeze([{id:'r1:house:snow:small:017',from:[23,1,15],to:[23,1,18],support:[23,1,19]},{id:'r1:house:mountain:small:019',from:[24,1,16],to:[27,1,20],support:[27,1,21]}]);
export function getBuilder5Session08Houses(){
 const prior=getBuilder5Session07Houses();
 return SPECS.map((s,i)=>{const p=HEARTH_MOUNTS[i],b=prior[i];if(b.id!==p.id)throw Error('mount identity drift');let changes=0;
 const fixtures=s.fixtures.map(f=>{if(f.asset!=='pack4:064'||f.x!==p.from[0]||f.z!==p.from[2])return f;changes++;return {...f,x:p.to[0],z:p.to[2]}});
 if(changes!==1)throw Error('mount source drift');
 const next=compileM2ArchitecturalSpec({...s,fixtures});
 if(next.placements.length!==b.placements.length||next.walkable.length!==b.walkable.length)throw Error('mount count drift');
 return next;
 });
}
