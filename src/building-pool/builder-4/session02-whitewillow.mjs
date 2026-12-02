import {getHearthsSession52Commerce} from '../builder-b-hearths/session52-commerce.mjs';
export const WHITEWILLOW_ID='r2:general-store:snow:medium:03';
export const WHITEWILLOW_PIERS=Object.freeze([[28,13],[17,30],[45,30],[24,46],[37,30],[34,14],[12,28],[24,12],[21,28],[49,28],[19,44],[28,44],[41,27]].map(Object.freeze));
export function getBuilder4WhitewillowOriginal(){const b=getHearthsSession52Commerce().find(b=>b.id===WHITEWILLOW_ID);if(!b)throw Error('Missing Whitewillow');return b;}
export function getBuilder4WhitewillowSuccessor(){const b=getBuilder4WhitewillowOriginal(),keys=new Set(b.voxels.map(v=>[v.x,v.y,v.z].join(',')));const extra=WHITEWILLOW_PIERS.flatMap(([x,z])=>[2,3,4,5].map(y=>({x,y,z,kind:'wall',material:'pack2:013',architecturalRole:'grounded-commercial-bearing-pier'})));for(const v of extra){const k=[v.x,v.y,v.z].join(',');if(keys.has(k))throw Error('overlap '+k);keys.add(k);}return {...b,voxels:[...b.voxels,...extra].sort((a,b)=>a.y-b.y||a.z-b.z||a.x-b.x)};}
