import {foldedCompleteOverlay63} from './folded-complete-controller-sixtythree.mjs';
const F=Object.freeze,K=(x,y,z)=>[x,y,z].join(','),P=q=>K(q.x,q.y,q.z),S=q=>K(Math.floor(q.x/16),Math.floor(q.y/16),Math.floor(q.z/16)),D=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],AIR='aw:air';
// Exact dirty section and exposed symbolic face delta, not GPU mesh ownership.
export function returnFaceDelta64(w,p,bs,a,x,v,shortcuts,seal,{experimental=false,index}={}){
 if(experimental!==true||!Number.isInteger(index)||index<0||index>=4||shortcuts?.length!==4)return null;
 const primary=[0,1,2],open=[...bs,a,...x,...v].map(q=>q.id),returns=shortcuts.slice(0,index).map(q=>q.id),q=shortcuts[index];
 const before=foldedCompleteOverlay63(w,p,bs,a,x,v,shortcuts,seal,{experimental:true,primary,open,returns}),after=foldedCompleteOverlay63(w,p,bs,a,x,v,shortcuts,seal,{experimental:true,primary,open,returns:[...returns,q.id]});if(!before||!after)return null;
 const old=new Map(before.changes.map(c=>[P(c),c])),changed=[],allowed=new Set(q.gate.map(P));
 for(const c of after.changes){const k=P(c),b=old.get(k);if(!b||b.old!==c.old)return null;if(b.material!==c.material){if(!allowed.has(k)||c.material!==AIR||b.material===AIR)return null;changed.push(F({...c,previous:b.material}));}old.delete(k);}
 if(old.size||changed.length!==allowed.size||changed.length!==3)return null;
 const cells=new Map();for(const c of changed){cells.set(P(c),c);for(const [dx,dy,dz] of D){const q={x:c.x+dx,y:c.y+dy,z:c.z+dz};cells.set(P(q),q);}}
 const dirty=new Set(),removed=[],added=[];
 const face=(read,c,i)=>{const m=read(c.x,c.y,c.z),[dx,dy,dz]=D[i];return m!==AIR&&read(c.x+dx,c.y+dy,c.z+dz)===AIR?m:null;};
 for(const c of cells.values())for(let i=0;i<6;i++){const a=face(before.cell,c,i),b=face(after.cell,c,i);if(a===b)continue;dirty.add(S(c));if(a!==null)removed.push(F({x:c.x,y:c.y,z:c.z,face:i,material:a}));if(b!==null)added.push(F({x:c.x,y:c.y,z:c.z,face:i,material:b}));}
 for(const c of changed)dirty.add(S(c));
 return F({id:q.id,changed:F(changed),dirty:F([...dirty].sort()),removed:F(removed),added:F(added),descriptors:after.changes.length,requiresCanonicalRenderer:true});
}
