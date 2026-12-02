// Builder3 isolated S15 reversible preview; original blueprint and source IDs remain immutable.
// Proposed masonry substitutions require creator/material review; never auto-activate.
import {getBuilder3Session13CityWall,BUILDER3_S13_CITY_WALL_PLANS} from './session13-city-walls.mjs';
import {CORE_MASONRY} from '../../block-packs/pack-1/core-masonry.mjs';
import {stoneShapeDescriptor} from '../../block-packs/pack-1/stone-shapes.mjs';
import {pack3FortifiedById} from '../../block-packs/pack-3/fortified-pieces.mjs';
import {pack3RoofById} from '../../block-packs/pack-3/roofing-materials.mjs';
import {pack4BuilderPlacement} from '../../block-packs/pack-4/builder-handoff.mjs';
import {desertCandidate} from '../../auto-block-catalog/biome130/desert.mjs';
import {BIOME_ARCHITECTURE_094_096,physicalBoxes} from '../../auto-block-catalog/biome130/architecture-094-096.mjs';
const E=1e-7,full=[0,0,0,1,1,1],fullTop=b=>b.some(q=>q[0]===0&&q[2]===0&&q[3]===1&&q[5]===1&&q[4]===1);
const contact=(a,b)=>a.some(x=>Math.abs(x[4]-1)<E&&b.some(y=>Math.abs(y[1])<E&&Math.min(x[3],y[3])-Math.max(x[0],y[0])>E&&Math.min(x[5],y[5])-Math.max(x[2],y[2])>E));
function yaw(p,x,z){let best=Infinity,r=0;for(let i=1;i<p.path.length;i++){const [a,b]=p.path[i-1],[c,d]=p.path[i],dx=x-Math.max(Math.min(a,c),Math.min(Math.max(a,c),x)),dz=z-Math.max(Math.min(b,d),Math.min(Math.max(b,d),z)),v=dx*dx+dz*dz;if(v<best){best=v;r=a===c?1:0;}}return r;}
function shape(ref,rot,at){if(ref==='builtin:stone')return null; // no fabricated builtin descriptor
 if(ref==='pack1:002')return CORE_MASONRY.find(a=>a.roster===2).collision.boxes;
 if(['pack1:007','pack1:008','pack1:010'].includes(ref))return stoneShapeDescriptor({'pack1:007':15,'pack1:008':16,'pack1:010':18}[ref],{rotation:rot,variant:'lower'}).boxes;
 if(ref==='pack3:070')return pack3FortifiedById(117,rot).collision.boxes;
 if(ref==='pack3:025'||ref==='pack3:026')return pack3RoofById(ref==='pack3:025'?111:112).collision.boxes;
 if(ref==='biome130:006')return desertCandidate(ref).shape.boxes;
 if(ref==='biome130:094')return physicalBoxes(BIOME_ARCHITECTURE_094_096.find(a=>a.ordinal===94),rot);
 if(ref==='pack4:057')return pack4BuilderPlacement({at,asset:ref,orientation:'north'}).physical.collision;
 throw Error('unrecognized source '+ref);
}
export function buildWallAlternative(id){
 const bp=getBuilder3Session13CityWall(id),p=BUILDER3_S13_CITY_WALL_PLANS.find(x=>id==='r3:city-wall:'+x.biome+':'+x.size+':'+x.variant),{width:w,depth:d,height:h}=bp.envelope,n=w*d*h;
 const source=new Uint8Array(n),alternate=new Uint8Array(n),variants=[null],keys=new Map(),changed={},stats={cells:0,changed:0,sourceBoxes:0,alternateBoxes:0,unresolvedBuiltin:0,verticalPairs:0,knownPairs:0,priorGaps:0,alternateGaps:0,improved:0,regressed:0,unresolvedPairs:0,roofNoBelow:0,baseGuardCells:0,fullBaseGuardCells:0,upperCrenels:0,routeSupportPositions:0,fullRouteSupports:0,stairRouteSupports:0,unresolvedRouteSupports:0,nonFullRouteSupports:0,roofUndersides:0,fullRoofUndersides:0},mounts=[],examples=[];
 const index=(x,y,z)=>x>=0&&x<w&&y>=0&&y<h&&z>=0&&z<d?(y*d+z)*w+x:-1;
 const lookup=(a,x,y,z)=>variants[a[index(x,y,z)]||0];
 const variant=(ref,rot,at)=>{const k=ref+'|'+rot;if(!keys.has(k)){if(variants.length>=256)throw Error('variant cap');const boxes=shape(ref,rot,at);keys.set(k,variants.length);variants.push({ref,rot,boxes});}return keys.get(k)};
 for(const m of bp.modules)for(const [x,y,z,ref] of m.cells){const i=index(x,y,z);if(i<0||source[i])throw Error('source duplicate/out of bounds');source[i]=variant(ref,ref==='pack3:070'?yaw(p,x,z):0,[x,y,z]);stats.cells++;}
 for(const m of bp.modules)for(const [x,y,z,ref] of m.cells){const i=index(x,y,z),a=variants[source[i]],above=!!source[index(x,y+1,z)];let why=null;
 if(ref==='pack1:007')why='full-height deck and mount support';
 else if(ref==='pack3:070'&&y===p.steps+1)why='continuous full-height base guard';
 else if((ref==='pack3:025'||ref==='pack3:026')&&above)why='stacked roof core';
 else if(ref==='biome130:094')why='snow insulation lacks vertical face contact; masonry alternative';
 alternate[i]=why?variant('pack1:002',0,[x,y,z]):source[i];
 const b=variants[alternate[i]];if(why){stats.changed++;changed[why]=(changed[why]||0)+1;}
 if(a.boxes){stats.sourceBoxes+=a.boxes.length;stats.alternateBoxes+=b.boxes.length;}else stats.unresolvedBuiltin++;
 if(ref==='pack3:070'){if(y===p.steps+1){stats.baseGuardCells++;if(b.boxes.some(q=>q.every((v,j)=>v===full[j])))stats.fullBaseGuardCells++;}else if(b.ref===ref)stats.upperCrenels++;}
 }
 const pairs=new Map(),touch=(a,b)=>{const k=a.ref+'|'+a.rot+'>'+b.ref+'|'+b.rot;if(!pairs.has(k))pairs.set(k,contact(a.boxes,b.boxes));return pairs.get(k)};
 for(const m of bp.modules)for(const [x,y,z,ref] of m.cells){const i=index(x,y,z),a=variants[source[i]],b=variants[alternate[i]],u=lookup(source,x,y-1,z),v=lookup(alternate,x,y-1,z);
 if(!u){if(m.role.includes('roof')&&m.role!=='roof')stats.roofNoBelow++;continue;}stats.verticalPairs++;
 if(!a.boxes||!u.boxes||!b.boxes||!v.boxes){stats.unresolvedPairs++;continue;}stats.knownPairs++;const prior=touch(u,a),after=touch(v,b);if(!prior)stats.priorGaps++;if(!after){stats.alternateGaps++;if(examples.length<12)examples.push({at:[x,y,z],below:v.ref,above:b.ref});}if(!prior&&after)stats.improved++;if(prior&&!after)stats.regressed++;
 if(ref==='pack4:057'){const q=pack4BuilderPlacement({at:[x,y,z],asset:ref,orientation:'north'});mounts.push({at:q.at,supportAt:q.supportAt,candidateId:q.candidateId,rotation:q.rotation,sourceContact:prior,alternateContact:after,fullSupport:fullTop(v.boxes),collisionBoxes:q.physical.collision.length,visibleBoxes:q.physical.visible.length});}
 }
 for(const q of bp.clearances)for(let x=q.x;x<q.x+q.width;x++)for(let z=q.z;z<q.z+q.depth;z++){stats.routeSupportPositions++;const c=lookup(alternate,x,q.y-1,z);if(!c?.boxes)stats.unresolvedRouteSupports++;else if(c.ref==='pack1:008')stats.stairRouteSupports++;else if(fullTop(c.boxes))stats.fullRouteSupports++;else stats.nonFullRouteSupports++;}
 for(const s of bp.spaces.filter(s=>s.kind.startsWith('covered'))){const q=s.bounds;for(let x=q.x;x<q.x+q.width;x++)for(let z=q.z;z<q.z+q.depth;z++){stats.roofUndersides++;const c=lookup(alternate,x,q.y+3,z);if(c?.boxes?.some(b=>b[0]===0&&b[2]===0&&b[3]===1&&b[5]===1&&b[1]===0))stats.fullRoofUndersides++;}}
 return {bp,p,source,alternate,variants,index,lookup,report:{id,...stats,changedByReason:changed,mounts,examples,originalUnchanged:true,materialAlternativeOnly:true,livePlaced:false,loadQualified:false}};
}
