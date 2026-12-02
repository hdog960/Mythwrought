// Builder 2 S07: exact S49 sidecar policy, no per-cell object/string map.
// Immutable original module arrays remain materialized; occupancy uses 512 bytes per section.
// Bounded yaw cache; no runtime, shared producer, or source geometry changes.
import {wallPhysicalYaw} from '../builder-a/session49-wall-physical-alternative.mjs';
const section=(x,y,z)=>[Math.floor(x/16),Math.floor(y/16),Math.floor(z/16)].join(',');
const offset=(x,y,z)=>(x&15)+16*(z&15)+256*(y&15);
export function* compactWallMaterialSidecar(bp,p,stats={}){
 const sections=new Map(),yawCache=new Map(),limit=2048;
 Object.assign(stats,{sourceCells:0,sections:0,occupancyBytes:0,peakYawEntries:0,aboveChecks:0,yielded:0,remainingOccupancyBytes:0,remainingYawEntries:0});
 try{
  for(const m of bp.modules)for(const [x,y,z] of m.cells){
   if(![x,y,z].every(Number.isSafeInteger))throw Error('invalid source coordinate');
   const k=section(x,y,z),i=offset(x,y,z),w=i>>>5,b=1<<(i&31);
   let a=sections.get(k);if(!a){a=new Uint32Array(128);sections.set(k,a);}
   if((a[w]&b)!==0)throw Error('duplicate source');
   a[w]|=b;stats.sourceCells++;
  }
  stats.sections=sections.size;stats.occupancyBytes=sections.size*512;stats.remainingOccupancyBytes=stats.occupancyBytes;
  const has=(x,y,z)=>{const a=sections.get(section(x,y,z));if(!a)return false;const i=offset(x,y,z);return (a[i>>>5]&(1<<(i&31)))!==0;};
  for(const m of bp.modules)for(const [x,y,z,ref] of m.cells){
   let yaw=0;
   if(['pack3:069','pack3:070','pack3:071','biome130:094'].includes(ref)){
    const k=x+','+z;
    if(!yawCache.has(k)){if(yawCache.size===limit)yawCache.delete(yawCache.keys().next().value);yawCache.set(k,wallPhysicalYaw(p,x,z));}
    yaw=yawCache.get(k);stats.peakYawEntries=Math.max(stats.peakYawEntries,yawCache.size);
   }
   const above=has(x,y+1,z);stats.aboveChecks++;
   let alternate=ref,why=null;
   if(ref==='pack1:007'&&(m.role==='floor'||m.role==='roof'))why='full-height level tread and continuous support';
   if(ref==='pack3:071'&&m.role.includes('pillar'))why='full-height roof bearing pillar';
   if(['pack3:023','pack3:025','pack3:026'].includes(ref)&&above)why='stacked roof core';
   if(ref==='pack3:070'&&above)why='stacked battlement bearing';
   if(['biome130:094','biome130:101'].includes(ref))why='regional source has no positive vertical boundary bearing; proposed full masonry core';
   if(why)alternate='pack1:002';
   stats.yielded++;
   yield {at:[x,y,z],role:m.role,sourceRef:ref,sourceYaw:yaw,alternateRef:alternate,alternateYaw:why?0:yaw,reason:why,variant:'lower',livePlaced:false};
  }
 }finally{sections.clear();yawCache.clear();stats.remainingOccupancyBytes=0;stats.remainingYawEntries=0;}
}
