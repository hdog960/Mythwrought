import assert from'node:assert/strict';
export function exactExteriorAcademy53Witness({id,version,contract,local,part,worldAt,origin,neighbor,neighborClear,ray,stockRay}) {
 if(id!=='r4:arcane-academy:enchanted-forest:small:02'||version!=='695c1b94caac5abb506f7e916e261d28a44797ad1f342d9f5755b671b911dedd'||contract!=='990eb6d7b01a0553530a4612584888df31882d4fd82f0636a4b8788bff839679')return null;
 const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);if(!eq(local,[14,3,46])||!eq(part,[.49,.045,0,.51,.955,.045])||!eq(worldAt,local.map((x,i)=>x+origin[i]))||!eq(neighbor,[worldAt[0],worldAt[1],worldAt[2]-1])||!neighborClear)return null;
 const witnesses=[];for(const distance of[.003,.20]){const eye=[worldAt[0]+.5,worldAt[1]+.5,worldAt[2]-distance],dir=[0,0,1],hit=ray(eye,dir,distance+.003),stock=stockRay(eye,dir,distance+.003);if(!hit||!eq(hit.cell,worldAt)||!eq(hit.normal,[0,0,-1])||Math.abs(hit.distance-distance)>1e-6||stock)return null;witnesses.push({eye,dir,distance:hit.distance,normal:hit.normal,stockDistance:null});}
 return{...witnesses[0],exteriorBoundary:true,neighbor,farther:witnesses[1]};
}
