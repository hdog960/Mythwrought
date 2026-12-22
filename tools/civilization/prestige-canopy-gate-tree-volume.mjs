// Narrow exception for tree-only clearance outside an actual Canopy Gate's
// authored terrain footprint. Placement/road/brush reservations stay intact.
// The gate plan's ±6 x ±3 terrain footprint is validated in planCanopyGate.
const point=at=>Array.isArray(at)&&at.length===3&&at.every(Number.isSafeInteger);
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const key=at=>at.join(',');
export function canopyGateTreeVolumeDisjoint(world,at,group,records){
 if(!point(at)||!Array.isArray(group)||!group.length||!group.every(point)||!group.some(c=>same(c,at))||
    !Array.isArray(records)||!records.length||records.some(r=>r.kind!=='canopyGate'))return false;
 const base=world?.base??world;
 if(base?.generationProfile?.generator!=='mythwrought-world-ascension-v120'||base.authoredTerrain||base.seed!==world.seed||
    typeof base.liveDistrictAt!=='function'||typeof base.naturalAndLandmarkBlock!=='function')return false;
 const gate=base.liveDistrictAt(at[0],at[2])?.canopyGate;
 if(!gate||gate.kind!=='canopy-gate'||gate.seed!==world.seed||gate.optIn!==true||!['x','z'].includes(gate.axis)||
    !point(gate.origin)||!Array.isArray(gate.cells)||!gate.cells.length||records.some(r=>!same(r.plan,gate)))return false;
 const [gx,,gz]=gate.origin,keys=new Set();
 for(const row of gate.cells){
   if(!Array.isArray(row)||row.length!==4||!row.every(Number.isSafeInteger))return false;
   const [x,y,z,id]=row,p=[x,y,z],k=key(p);
   if(keys.has(k)||world.get(...p)!==id||base.naturalAndLandmarkBlock(...p)!==id||
      base.edits?.has(k)||world.edits?.has(k)||world.getPack2State?.(...p)||
      world.manual14Layer?.get?.(p)||world.pack3Runtime?.get?.(p)||world.pack5Layer?.cell?.(p))return false;
   keys.add(k);
 }
 // All cells of the nominated whole-tree group must stay off the gate's
 // authored ground/access footprint and away from occupied or face-adjacent
 // gate cells. A real overlap or uncertain source continues to refuse.
 for(const [x,y,z] of group){
   const u=gate.axis==='x'?x-gx:z-gz,v=gate.axis==='x'?z-gz:x-gx;
   if(Math.abs(u)<=6&&Math.abs(v)<=3)return false;
   for(const [dx,dy,dz] of [[0,0,0],[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]])
     if(keys.has(key([x+dx,y+dy,z+dz])))return false;
 }
 return true;
}

/** Keep every ordinary reservation except a positively proved Canopy Gate
 * column for this whole tree only. The supplied read still checks water,
 * exact saved cells, region, biome, and all independent owner guards. */
export function attachCanopyGateTreeReservation(reservedAt,{claimed,claimRecords,heldAt,reservedExceptClaim}){
 reservedAt.generatedTreeCell=(activeWorld,at,group)=>{
   const [x,y,z]=at,k=x+','+z;
   if(!claimed.has(k))return reservedAt(x,y,z);
   if(heldAt(x,y,z)!==false||!canopyGateTreeVolumeDisjoint(activeWorld,at,group,claimRecords.get(k)))return true;
   return reservedExceptClaim(x,y,z);
 };
 return reservedAt;
}
