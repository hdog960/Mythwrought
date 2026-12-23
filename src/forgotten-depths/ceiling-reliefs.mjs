// FD6 candidate v5: ceiling-attached environmental reliefs using existing
// full cubes. No emissive claim, new material IDs, natural mount or new mode.
const FORMS=Object.freeze({
 "forgotten-prison":"iron-grate-canopy",
 "forbidden-archives":"coffered-vault",
 "eternal-catacombs":"ossuary-ribs",
 "fallen-sanctuary":"suspended-cross-vault",
 "abandoned-foundry":"overhead-conduits",
 "sunken-treasury":"pendant-vault",
 "drowned-kingdom":"mineral-drip-clusters",
 "shattered-conclave":"fractured-crystal-ribs"
});
const ROLES=new Set(["gallery","junction","guardroom","archive","crypt","workshop","sanctuary","hub","optional-wing"]);
export function ceilingRelief(room,theme,base){
 if(!ROLES.has(room.role)||!FORMS[theme.id])return null;
 const top=room.inner.y1,rows=[];
 for(let u=-3;u<=3;u++)for(let z=-3;z<=3;z++){
  const a=Math.abs(u),b=Math.abs(z);let depth=0;
  switch(theme.id){
   case "forgotten-prison":depth=(a===2||b===2)?1:0;break;
   case "forbidden-archives":depth=(a===3||b===3||u===0&&z===0)?(u===0&&z===0?2:1):0;break;
   case "eternal-catacombs":depth=(b===2)?(a>=2?2:1):0;break;
   case "fallen-sanctuary":depth=(u===0||z===0)?(a+b===0?3:1):0;break;
   case "abandoned-foundry":depth=(a===2)?2:(z===0&&a<=2?1:0);break;
   case "sunken-treasury":depth=(a===2&&b===2)?3:(a<=2&&b<=2&&(a===2||b===2)?1:0);break;
   case "drowned-kingdom":depth=(a===2&&b===1)?3:(a===1&&b===1?1:0);break;
   case "shattered-conclave":depth=(u===z&&u!==0)?(a===3?3:1):(u===-z&&u>0?2:0);break;
  }
  if(!depth)continue;
  // An uninterrupted attachment to original roof, never changes the shell.
  if(base.cell(room.x+u,top+1,room.z+z)!==1)continue;
  for(let d=0;d<depth;d++){
   const p=[room.x+u,top-d,room.z+z];if(p[1]<room.y+6||base.cell(...p)!==2)break;
   rows.push(Object.freeze({cell:Object.freeze(p),material:d===depth-1?theme.accent:theme.feature}));
  }
 }
 return rows.length?Object.freeze({id:`relief-v5:${room.id}:${theme.id}`,form:FORMS[theme.id],roomId:room.id,cells:Object.freeze(rows)}):null;
}
