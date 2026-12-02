// Actual candidate geometry audit, default yaw0/lower only; no final physical acceptance.
import {getBuilder3Session13CityWall,BUILDER3_S13_CITY_WALL_PLANS} from './session13-city-walls.mjs';
import {STONE_SHAPES,stoneShapeDescriptor} from '../../block-packs/pack-1/stone-shapes.mjs';
import {PACK3_ROOFING_ASSETS} from '../../block-packs/pack-3/roofing-materials.mjs';
import {PACK3_FORTIFIED_ASSETS} from '../../block-packs/pack-3/fortified-pieces.mjs';
import {pack4BuilderPlacement} from '../../block-packs/pack-4/builder-handoff.mjs';
export function auditBuilder3WallPreview(id){
 const b=getBuilder3Session13CityWall(id),w=b.envelope.width,d=b.envelope.depth,h=b.envelope.height,grid=new Uint8Array(w*d*h),refs=[''],map=new Map(),assetCounts={},shapes={};
 const idx=(x,y,z)=>(y*d+z)*w+x;
 for(const mod of b.modules)for(const [x,y,z,a] of mod.cells){if(!map.has(a)){map.set(a,refs.length);refs.push(a)}grid[idx(x,y,z)]=map.get(a);assetCounts[a]=(assetCounts[a]??0)+1;}
 for(const a of refs.slice(1)){const n=+a.slice(6);if(a.startsWith('pack1:'))shapes[a]=stoneShapeDescriptor(STONE_SHAPES.find(q=>q.roster===n).id,{rotation:0,variant:'lower'}).boxes;else if(a.startsWith('pack3:'))shapes[a]=(PACK3_ROOFING_ASSETS.find(q=>q.roster===n)??PACK3_FORTIFIED_ASSETS.find(q=>q.roster===n)).boxes;}
 let resolved=0,boxInstances=0,knownVertical=0,contact=0,gap=0,unknownBelow=0,noCellBelow=0;const contactByPair={},mounts=[];
 for(const [a,boxes] of Object.entries(shapes))if(!boxes.every(q=>q.length===6&&q.every(Number.isFinite)&&[0,1,2].every(i=>q[i]>=0&&q[i+3]<=1&&q[i+3]>q[i])))throw Error('invalid producer box '+a);
 for(const mod of b.modules)for(const [x,y,z,a] of mod.cells){if(a.startsWith('pack4:')){const q=pack4BuilderPlacement({at:[x,y,z],asset:a,orientation:'north'}),below=refs[grid[idx(x,y-1,z)]],bb=shapes[below],maxY=bb?Math.max(...bb.map(v=>v[4])):null;mounts.push({at:q.at,asset:a,candidateId:q.candidateId,supportAt:q.supportAt,sourceBelow:below,physicalBoxes:q.physical.collision.length,visibleBoxes:q.physical.visible.length,belowTop:maxY,verticalGap:maxY===null?null:1-maxY});continue}const boxes=shapes[a];if(!boxes)continue;resolved++;boxInstances+=boxes.length;if(y===0)continue;const below=refs[grid[idx(x,y-1,z)]];if(!below){noCellBelow++;continue}const bs=shapes[below];if(!bs){unknownBelow++;continue}knownVertical++;const touching=boxes.some(t=>t[1]===0&&bs.some(v=>v[4]===1&&Math.min(t[3],v[3])>Math.max(t[0],v[0])&&Math.min(t[5],v[5])>Math.max(t[2],v[2])));const k=mod.role+'|'+a+'<-'+below,rec=contactByPair[k]??={touch:0,gap:0};if(touching){contact++;rec.touch++}else{gap++;rec.gap++}}
 return {id,assetCounts,resolved,boxInstances,knownVertical,contact,gap,unknownBelow,noCellBelow,contactByPair,mounts,pack2Cells:0,pack5Cells:0};
}
