// Nominate a lawful institution hill base from the already surveyed natural bearing.
// No authority: stock terrain preparation and mounted fit still decide every cell.
export function chooseInstitutionHillBase(terrain,{x,z,width,depth,preferredBaseY,permitSparse=false,allowsBaseY=()=>true}){
 if(!terrain||![x,z,width,depth,preferredBaseY].every(Number.isSafeInteger)||width<1||depth<1)return null;
 const {top,missing,size,stride,startX,startZ}=terrain;
 const l=x-1-startX,t=z-1-startZ,r=x+width+1-startX,b=z+depth+1-startZ;
 if(l<0||t<0||r>size||b>size)return null; const unknown=missing[b*stride+r]-missing[b*stride+l]-missing[t*stride+r]+missing[t*stride+l]; if(unknown && (!permitSparse || unknown>(r-l)*(b-t)*0.20))return null;
 let low=Infinity,high=-Infinity; const levels=new Map();
 for(let dz=t;dz<b;dz++)for(let dx=l;dx<r;dx++){const i=dz*stride+dx;if(missing[i+stride+1]-missing[i+stride]-missing[i+1]+missing[i])continue;const y=top[dz*size+dx];low=Math.min(low,y);high=Math.max(high,y);levels.set(y,(levels.get(y)||0)+1)}
 // Exactly five cut blocks or ten fill blocks; no cap relaxation.
 const min=high-4,max=low+11;if(min>max)return null;
 const options=[]; for(let baseY=min;baseY<=max;baseY++){if(!allowsBaseY(baseY))continue;const padY=baseY-1;let edits=0;for(const [y,n] of levels)edits+=Math.abs(y-padY)*n;
 options.push({baseY,padY,low,high,maxCut:Math.max(0,high-padY),maxFill:Math.max(0,padY-low),terrainEditsEstimate:edits,unknown,shift:Math.abs(baseY-preferredBaseY)});}
 return options.sort((a,b)=>a.terrainEditsEstimate-b.terrainEditsEstimate||a.shift-b.shift||a.maxCut-b.maxCut||a.baseY-b.baseY)[0]??null;
}