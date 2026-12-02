import {getFrostdenDoorSuccessor} from '../builder-c-bastions/session31-frostden-door.mjs';
import {ALTERNATE_ANCHORS} from '../builder-c-bastions/session45-early-orientation-successor.mjs';
import {BEARING_PLANS} from '../builder-c-bastions/session46-early-bearing-versions.mjs';
const ID='r2:pet-shop:snow:medium:04';
const key=(x,y,z)=>[x,y,z].join(',');
export function getBuilder6FrostdenComposedCandidate(){
 const bp=getFrostdenDoorSuccessor(), anchors=ALTERNATE_ANCHORS[ID], plan=BEARING_PLANS.find(p=>p.id===ID);
 if(bp.id!==ID||!anchors||!plan)throw Error('Frostden predecessor mismatch');
 let n=0;
 const voxels=bp.voxels.map(v=>{const yaw=anchors[key(v.x,v.y,v.z)];if(yaw===undefined)return v;if(v.kind!=='fixture'||v.orientation!==undefined)throw Error('orientation predecessor mismatch');n++;return {...v,orientation:yaw}});
 if(n!==Object.keys(anchors).length)throw Error('missing fixture anchor');
 const occupied=new Map(voxels.map(v=>[key(v.x,v.y,v.z),v]));
 const added=[];
 for(const {x,z} of plan.piers){
  if(occupied.get(key(x,1,z))?.kind!=='floor'||occupied.get(key(x,6,z))?.material!=='pack2:013')throw Error('unsupported pier');
  for(let y=2;y<=5;y++){const k=key(x,y,z);if(occupied.has(k)||bp.openings.some(o=>o.x===x&&o.z===z))throw Error('pier conflicts with corrected source');const v={x,y,z,kind:'wall',material:'pack2:013',role:'S46 early bounded roof bearing pier'};occupied.set(k,v);added.push(v);}
 }
 if(added.length!==plan.addedCells)throw Error('pier count mismatch');
 return {...bp,voxels:[...voxels,...added].sort((a,b)=>a.y-b.y||a.z-b.z||a.x-b.x),sourceSupportAudits:[...bp.sourceSupportAudits,...plan.piers.map(({x,z})=>({x,z,roofElevation:6}))],builder6Composition:{quotaDelta:0,door:'S31',orientation:'S45',bearingCoordinates:'S46',combinedPhysicalQualified:false,historyQualified:false,structuralStrengthQualified:false,terrainContactQualified:false,visualQualified:false}};
}
