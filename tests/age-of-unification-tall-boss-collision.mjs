// Exact native harness for the two original tall Dungeon boss dimensions.
import {normalizeSpecies,getSpecies,speciesRegistry} from '../src/mobs/species.mjs';
import {createWorldQuery} from '../src/mobs/world-query.mjs';
import {BLOCK} from '../src/voxel.mjs';
import {FD_BOSSES} from '../src/forgotten-depths/bosses.mjs';
let n=0;const eq=(a,b)=>{n++;if(!Object.is(a,b))throw Error(JSON.stringify({n,a,b}))};
let ceiling=99;
const query=createWorldQuery({get:(x,y,z)=>y<0||y===ceiling?BLOCK.GRASS:BLOCK.AIR},{resident:()=>true});
const base=getSpecies('troll');
for(const d of FD_BOSSES.filter(x=>x.height>3.5)){
 const raw={...base,id:d.id,displayName:d.name,body:{...base.body,radius:d.radius,height:d.height},render:{...base.render,model:d.id}};
 const s=normalizeSpecies(raw,{dungeon:true});eq(s.body.height,d.height);eq(s.body.radius,d.radius);eq(s.body.dungeon,true);
 eq(query.volume([.5,0,.5],s.body),'clear');eq(query.grounded([.5,0,.5],s.body),true);
 ceiling=Math.ceil(d.height)-1;eq(query.volume([.5,0,.5],s.body),'solid');ceiling=99;
 eq(query.volume([.5,0,.5],{radius:d.radius,height:d.height}),'unknown');
 let denied=false;try{normalizeSpecies(raw)}catch{denied=true}eq(denied,true);
 eq(query.volume([.5,0,.5],{radius:d.radius,height:4.21,dungeon:true}),'unknown');
}
eq(speciesRegistry.length,40);eq(speciesRegistry.every(s=>!Object.hasOwn(s.body,'dungeon')),true);
console.log('AU9 tall boss collision assertions:',n);
