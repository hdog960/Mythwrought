import {deriveWatchtowerLookoutPosts} from '../../src/civilization/original-watchtower-lookout.mjs';
import {runtimeSectionForY} from '../../src/world-height.mjs';
const candidate=(base,top,point,next)=>{const [x,y,z]=point,min=base[1]+Math.min(5,(top[1]-base[1])/2);return runtimeSectionForY(y)===1&&y<32&&y>=min&&y<top[1]&&next[1]>y&&Math.hypot(x-base[0],y-base[1],z-base[2])<=25;};
// Exact mounted course; this is only geometric eligibility for the existing residency gate.
export function alignedRetreatIndices(course){if(!Array.isArray(course)||course.length<4)return [];const base=course[0],top=course.at(-1),out=[];for(let i=course.length-3;i>0;i--)if(candidate(base,top,course[i],course[i+1]))out.push(i);return out;}
// Static optimistic screen: source nodes may mount full or upper-half feet. Reject only if
// every exact source-node level combination is impossible. The mounted course still validates
// actual collision, native movement and residency independently.
export function createSourceLookoutRetreatAlignment(blueprint){const cells=deriveWatchtowerLookoutPosts(blueprint).cells,cache=new Map();return baseY=>{if(cache.has(baseY))return cache.get(baseY);const result=possible(cells,baseY);cache.set(baseY,result);return result;};}
export function sourceCanAlignLookoutRetreat(blueprint,baseY){return possible(deriveWatchtowerLookoutPosts(blueprint).cells,baseY);}
function possible(cells,baseY){
 if(!Number.isSafeInteger(baseY))return false;const variants=cell=>[[cell[0]+.5,cell[1]+baseY,cell[2]+.5],[cell[0]+.5,cell[1]+baseY-.5,cell[2]+.5]];
 for(let i=cells.length-3;i>0;i--)for(const b of variants(cells[0]))for(const t of variants(cells.at(-1)))for(const p of variants(cells[i]))for(const n of variants(cells[i+1]))if(candidate(b,t,p,n))return true;
 return false;
}

