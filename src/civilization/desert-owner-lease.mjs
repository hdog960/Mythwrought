const assert=(ok,message)=>{if(!ok)throw Error(message??'Invalid Desert owner lease')};
// Stage against the actual candidate expanded-layer owner, not the prior world
// pointer which is intentionally restored during Pack5 recovery. The published
// path arms an epoch only after the exact layers are committed, then never re-arms.
export function desertOwnerLease({world,manualLayer,pack5Layer,owner,readOwner,readRevision}){
 assert(world&&manualLayer&&pack5Layer&&owner&&typeof readOwner==='function'&&typeof readRevision==='function');
 assert(owner.view&&manualLayer.snapshot()===owner.view&&readOwner(world)===owner,'Unverified Desert expanded source owner');
 const layerRevision=pack5Layer.desertRevision;assert(Number.isSafeInteger(layerRevision));let publishedRevision=null;
 const exact=()=>readOwner(world)===owner&&manualLayer.snapshot()===owner.view&&pack5Layer.desertRevision===layerRevision&&pack5Layer.count()===owner.cells.length;
 const staged=()=>publishedRevision===null&&exact();
 function published(){if(!exact()||world.manual14Layer!==manualLayer||world.pack5Layer!==pack5Layer)return false;const now=readRevision();if(publishedRevision===null)publishedRevision=now;return now===publishedRevision;}
 return Object.freeze({staged,published});
}