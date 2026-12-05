// FD6 v6 corridor vault ornaments: existing material cubes attached to the original
// roof, only in the inter-room gap of ordinary passages. No secret or stair changes.
const FORMS=Object.freeze({
 "forgotten-prison":"iron lintels","forbidden-archives":"coffered passage",
 "eternal-catacombs":"ossuary arch ribs","fallen-sanctuary":"processional crown",
 "abandoned-foundry":"overhead conduit collars","sunken-treasury":"gilded vault ribs",
 "drowned-kingdom":"mineral crown clusters","shattered-conclave":"broken vault teeth"
});
export function corridorReliefs(base,theme){
 const rooms=new Map(base.rooms.map(r=>[r.id,r])),out=[];
 for(const e of base.corridors){
  if(e.kind==="hidden")continue;
  const a=rooms.get(e.a),b=rooms.get(e.b),x=e.axis==="x",i=x?"x":"z",lo=a[i]<b[i]?a:b,hi=lo===a?b:a;
  const start=lo.outer[i+"1"]+1,end=hi.outer[i+"0"]-1;
  if(start>end||!FORMS[theme.id])continue;
  const middle=Math.floor((start+end)/2),rows=[];
  for(let k=start;k<=end;k++)for(let side=-1;side<=1;side++){
   const d=k-middle,edge=Math.abs(side)===1;let put=false;
   switch(theme.id){
    case "forgotten-prison":put=d===0||edge&&Math.abs(d)===2;break;
    case "forbidden-archives":put=edge||d===0;break;
    case "eternal-catacombs":put=Math.abs(d)%3===0;break;
    case "fallen-sanctuary":put=d===0||!edge&&Math.abs(d)<=2;break;
    case "abandoned-foundry":put=edge&&Math.abs(d)<=3||d===0;break;
    case "sunken-treasury":put=Math.abs(d)%4===0||!edge&&Math.abs(d)===1;break;
    case "drowned-kingdom":put=edge&&Math.abs(d)%2===0||d===0;break;
    case "shattered-conclave":put=side===Math.sign(d)||d===0;break;
   }
   if(!put)continue;
   const p=x?[k,e.inner.y1,e.inner.z0+1+side]:[e.inner.x0+1+side,e.inner.y1,k];
   if(base.rooms.some(q=>p[0]>=q.outer.x0&&p[0]<=q.outer.x1&&p[1]>=q.outer.y0&&p[1]<=q.outer.y1&&p[2]>=q.outer.z0&&p[2]<=q.outer.z1))continue;
   if(base.cell(...p)!==2||base.cell(p[0],p[1]+1,p[2])!==1||base.cell(p[0],p[1]-1,p[2])!==2||base.cell(p[0],p[1]-2,p[2])!==2||base.cell(p[0],p[1]-3,p[2])!==2)continue;
   rows.push(Object.freeze({cell:Object.freeze(p),material:edge?theme.feature:theme.accent}));
  }
  if(rows.length)out.push(Object.freeze({id:"corridor-relief-v6:"+e.id,edgeId:e.id,form:FORMS[theme.id],cells:Object.freeze(rows)}));
 }
 return Object.freeze(out);
}
