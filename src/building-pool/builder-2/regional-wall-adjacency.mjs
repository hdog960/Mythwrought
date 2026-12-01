// S03 wall-scale candidate adjacency, preserving original regional boxes.
import {wallMaterialSidecar,resolveRegionalWall} from '../builder-a/session49-wall-material-sidecar.mjs';
import {regionalMortarCandidate,REGIONAL_WALLS} from './regional-mortar.mjs';
import {positiveFaceContact} from './roof-contact.mjs';
const K=(x,y,z)=>[x,y,z].join(',');
const inUnit=b=>b.length===6&&[0,1,2].every(i=>b[i]>=0&&b[i+3]<=1&&b[i]<b[i+3]);
export function auditRegionalWallAdjacency(bp,plan,crate){
 const ref=REGIONAL_WALLS[bp.id];if(!ref)throw Error('ownership fence');
 const rows=new Map(),shapes=new Map(),pairs=new Map();
 const stats={id:bp.id,sourceCells:0,regionalCells:0,originalBoxes:0,mortarBoxes:0,mortarVolume:0,regionalToRegional:0,regionalToOther:0,contactPairs:0,gaps:0,regionalPairGaps:0,boundaryGaps:0,gapFamilies:{},examples:[],regionalShapesWithinPriorFullMasonry:true,routeCertificateReuse:'collision envelope subset only; support and controller unqualified',loadQualified:false,livePlaced:false};
 function shape(s){const regional=s.sourceRef===ref,k=regional?ref+'|'+s.sourceYaw:s.alternateRef+'|'+s.alternateYaw;
  if(!shapes.has(k)){let boxes,originalCount=0,mortarCount=0,volume=0;
   if(regional){const p=regionalMortarCandidate(bp.id,ref,s.sourceYaw);boxes=[...p.originalBoxes,...p.mortarBoxes];originalCount=p.originalBoxes.length;mortarCount=p.mortarBoxes.length;volume=p.mortarVolume;if(!boxes.every(inUnit))throw Error('prior full masonry envelope exceeded');}
   else if(s.alternateRef==='pack4:057'){if(crate.id!==bp.id||crate.at.join(',')!==s.at.join(',')||crate.rotation!==s.alternateYaw)throw Error('crate mismatch');boxes=crate.collisionBoxes;}
   else boxes=resolveRegionalWall(s.alternateRef,s.alternateYaw)?.boxes;
   if(!boxes)throw Error('unresolved '+k);shapes.set(k,{k,boxes,regional,originalCount,mortarCount,volume});
  }return shapes.get(k);
 }
 for(const s of wallMaterialSidecar(bp,plan)){const a=shape(s),key=K(...s.at);if(rows.has(key))throw Error('duplicate');rows.set(key,{a,at:s.at});stats.sourceCells++;
  if(a.regional){stats.regionalCells++;stats.originalBoxes+=a.originalCount;stats.mortarBoxes+=a.mortarCount;stats.mortarVolume+=a.volume;}
 }
 for(const {a,at:[x,y,z]} of rows.values()){const b=rows.get(K(x,y+1,z))?.a;if(!b||!(a.regional||b.regional))continue;
  const both=a.regional&&b.regional;stats[both?'regionalToRegional':'regionalToOther']++;const k=a.k+'>'+b.k;
  if(!pairs.has(k))pairs.set(k,positiveFaceContact(a.boxes,b.boxes,1));
  if(pairs.get(k))stats.contactPairs++;else{stats.gaps++;stats[both?'regionalPairGaps':'boundaryGaps']++;stats.gapFamilies[k]=(stats.gapFamilies[k]??0)+1;if(stats.examples.length<12)stats.examples.push({at:[x,y,z],pair:k});}
 }
 stats.mortarVolume=Number(stats.mortarVolume.toFixed(6));return stats;
}
