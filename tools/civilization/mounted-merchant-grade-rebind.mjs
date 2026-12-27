import {BLOCK,collides,worldKey} from '../../src/voxel.mjs';
import {verifyPavedVillageConnections} from '../../src/civilization/village-connection.mjs';
import {merchantGradeCourseCountMatches} from './merchant-grade-course-count.mjs';
const same=(a,b)=>a?.length===3&&b?.length===3&&a.every((x,i)=>x===b[i]);
/** Reconcile only an exact stock materialized first exterior stone tread. The
 * hill's pre-mount route remains immutable; the caller supplies the already
 * checked native candidate (not a user-selected changed route). No writes. */
export function rebindMountedMerchantGrade(world,candidate,courses,{outsideSearch,water}){
 if(!merchantGradeCourseCountMatches(candidate?.plan?.entrances,courses)||!Array.isArray(candidate.approaches)||candidate.approaches.length!==courses.length||!Array.isArray(candidate.approachFill)||typeof outsideSearch!=='function'||typeof water!=='function')return null;
 const result=[],changes=[];
 for(const [i,course] of courses.entries()){
  if(!Array.isArray(course)||course.length<3||course.some(p=>p.length!==3||!p.every(Number.isSafeInteger)||outsideSearch(p[0],p[2])||water(p[0],p[2])))return null;
  if(verifyPavedVillageConnections(world,[course]).ok){result.push(course);continue;}
  const [x,feet,z]=course[0],entry=candidate.plan.entrances[i],dir={north:[0,-1],south:[0,1],west:[-1,0],east:[1,0]}[entry.facing],raised=[x,feet+1,z];
  if(!dir||entry.at[0]+dir[0]!==x||entry.at[2]+dir[1]!==z||entry.at[1]-1!==raised[1]||!candidate.approaches[i].some(p=>same(p,raised)))return null;
  if(!candidate.approachFill.some(r=>r.x===x&&r.z===z&&r.fromY<=feet&&r.toYExclusive===feet+1))return null;
  if(world.get(x,feet,z)!==BLOCK.STONE||world.base?.edits?.get(worldKey(x,feet,z))!==BLOCK.STONE||!collides(world,x+.5,feet,z+.5)||collides(world,x+.5,feet+1,z+.5)||!collides(world,x+.5,feet+1-.002,z+.5))return null;
  const adjusted=[raised,...course.slice(1)];if(!verifyPavedVillageConnections(world,[adjusted]).ok)return null;result.push(adjusted);changes.push({routeIndex:i,from:course[0],to:raised,stone:[x,feet,z]});
 }
 return changes.length&&verifyPavedVillageConnections(world,result).ok?{courses:result,changes}:null;
}
