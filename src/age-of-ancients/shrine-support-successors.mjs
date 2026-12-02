import {originalShrines} from './shrine-blueprints-01.mjs';
// Preserve original source; only two effective same-ID successors.
function repairSupport(prior){return Object.freeze(prior.map(d=>{if(!["scholar","vital"].includes(d.slug))return d;const m=new Map(d.cells.map(c=>[c.slice(0,3).join(","),c]));const columns=d.slug==="scholar"?[[0,-3,5],[3,0,5]]:[[4,-7,3]];for(const [x,z,h] of columns){if(!m.has([x,0,z].join(",")))throw Error("foundation");for(let y=1;y<=h;y++){const k=[x,y,z].join(",");if(!m.has(k))m.set(k,Object.freeze([x,y,z,4]))}}return Object.freeze({...d,cells:Object.freeze([...m.values()].sort((a,b)=>a[1]-b[1]||a[2]-b[2]||a[0]-b[0])),supportSuccessor:1})}))}
export const effectiveFirstShrines=repairSupport(originalShrines);
