export function checkAddedPierCollisions(posts,choices4,choices5,p4,f,shop){
 const translate=(b,at)=>b.map((v,i)=>v+at[i%3]),intersects=(a,b)=>[0,1,2].every(i=>a[i]<b[i+3]-1e-9&&a[i+3]>b[i]+1e-9);
 const objects4=choices4.map(v=>({ref:v.ref,at:v.at,boxes:p4.pack4BuilderPlacement({at:v.at,asset:v.ref,candidateId:v.id,orientation:v.rotation}).physical.collision.map(b=>translate(b,v.at))}));
 const objects5=choices5.map(v=>({ref:v.ref,at:v.at,boxes:f.orientedParts(shop.SHOP_FIXTURES.find(x=>x.symbolicId===v.ref&&x.variant===v.variant),v.rotation).flatMap(p=>p.collisionBoxes.map(b=>translate(b,p.cell.map((n,i)=>n+v.at[i]))))}));
 let boxPairs=0,overlaps=[];for(const p of posts)for(let y=2;y<=5;y++)for(const o of [...objects4,...objects5])for(const b of o.boxes){boxPairs++;if(intersects(b,[p.x,y,p.z,p.x+1,y+1,p.z+1]))overlaps.push({pier:[p.x,y,p.z],fixture:o.at,ref:o.ref});}return {posts:posts.length,addedCells:posts.length*4,fixtures:objects4.length+objects5.length,boxPairs,overlaps};
}
