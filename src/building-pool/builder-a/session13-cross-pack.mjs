export function compareCommercialFixtures(bp,choices4,choices5,p4,f,shop){
 const translate=(b,at)=>b.map((v,i)=>v+at[i%3]),intersects=(a,b)=>[0,1,2].every(i=>a[i]<b[i+3]-1e-9&&a[i+3]>b[i]+1e-9);
 const objects4=choices4.map(v=>{const p=p4.pack4BuilderPlacement({at:v.at,asset:v.ref,candidateId:v.id,orientation:v.rotation});return {at:v.at,ref:v.ref,boxes:p.physical.collision.map(b=>translate(b,v.at))};});
 const objects5=choices5.map(v=>{const d=shop.SHOP_FIXTURES.find(x=>x.symbolicId===v.ref&&x.variant===v.variant);return {at:v.at,ref:v.ref,boxes:f.orientedParts(d,v.rotation).flatMap(p=>p.collisionBoxes.map(b=>translate(b,p.cell.map((n,i)=>n+v.at[i]))))};});
 let pairs=0,boxPairs=0,overlaps=[];
 for(const a of objects4)for(const b of objects5){pairs++;for(const x of a.boxes)for(const y of b.boxes){boxPairs++;if(intersects(x,y))overlaps.push({a:a.at,b:b.at,x,y});}}
 // Compare actual collision shapes to full-cube source structural cells. Full cubes were verified by S13 Pack1/2.
 const structural=new Set(bp.voxels.filter(v=>v.material==='pack1:002'||v.material==='pack2:013').map(v=>[v.x,v.y,v.z].join(',')));
 let structuralChecks=0,structuralOverlaps=[];
 for(const o of [...objects4,...objects5])for(const b of o.boxes)for(let x=Math.floor(b[0]);x<Math.ceil(b[3]);x++)for(let y=Math.floor(b[1]);y<Math.ceil(b[4]);y++)for(let z=Math.floor(b[2]);z<Math.ceil(b[5]);z++){structuralChecks++;if(structural.has([x,y,z].join(','))&&intersects(b,[x,y,z,x+1,y+1,z+1]))structuralOverlaps.push({ref:o.ref,at:o.at,cell:[x,y,z]});}
 return {id:bp.id,pack4:objects4.length,pack5:objects5.length,pairs,boxPairs,overlaps,structuralChecks,structuralOverlaps};
}
