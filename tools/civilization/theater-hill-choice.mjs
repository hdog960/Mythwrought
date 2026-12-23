// Exact duplicate poses are redundant; nearby shifts, heights or rotations are not.
const keys=new WeakMap();
export function addTheaterHillChoice(choices,pose,contract,limit){
 if(choices.length>=limit)return false;
 let seen=keys.get(choices);if(!seen){seen=new Set(choices.map(c=>`${c.pose.origin}:${c.pose.turns}`));keys.set(choices,seen);}
 const key=`${pose.origin}:${pose.turns}`;if(seen.has(key))return false;
 seen.add(key);choices.push({pose,contract});return true;
}
// Keep the normal nearest candidate first. Then spread the bounded actual hill
// attempts over the surveyed space rather than exhausting one tiny terrain pocket.
// Rotation/height are meaningful alternatives even on the exact same X/Z.
export function rankTheaterHillChoices(choices,limit){
 if(choices.length<=limit)return choices.slice();
 const selected=[choices[0]],used=new Set(selected),scores=choices.map(()=>Infinity);
 while(selected.length<limit){
   const a=selected.at(-1).pose;let best=-1,bestScore=-1;
   for(let i=0;i<choices.length;i++){
     if(used.has(choices[i]))continue;
     const b=choices[i].pose,dx=a.origin[0]-b.origin[0],dz=a.origin[2]-b.origin[2],dy=a.origin[1]-b.origin[1];
     scores[i]=Math.min(scores[i],dx*dx+dz*dz+dy*dy+Number(a.turns!==b.turns));
     if(scores[i]>bestScore){best=i;bestScore=scores[i];}
   }
   if(best<0)break;used.add(choices[best]);selected.push(choices[best]);
 }
 return selected;
}