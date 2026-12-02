// Isolated targeted readback of previously flagged window edge witnesses.
// A geometric face contact is not certification of a window's mounting/load ABI.
export function inspectFlaggedWindowContacts(b,issues,w,cube){
 const k=a=>a.join(","),by=new Map(b.cells.map(c=>[k(c.at),c])),turn={north:0,east:1,south:2,west:3},eps=1e-8;
 const unique=[...new Map(issues.filter(i=>i.kind==="window side backing absent").map(i=>[k(i.at),i.at])).values()],records=[];let comparisons=0;
 for(const at of unique){const c=by.get(k(at));if(c?.asset!=="pack4:030")throw Error("flagged source mismatch");const shape=w.windowShape(159,turn[c.facing]),contacts=[];
 for(const [axis,sign] of [[1,-1],[1,1],[0,-1],[0,1],[2,-1],[2,1]]){const n=[...at];n[axis]+=sign;const p=by.get(k(n));if(!p?.asset.startsWith("live:"))continue;
 for(const part of shape.visible)for(const q of cube.FULL_CUBE.boxes){comparisons++;const bb=part.bounds,edge=sign===1?bb[axis+3]:bb[axis],neighborEdge=sign===1?q[axis]:q[axis+3];if(Math.abs(edge-(sign+neighborEdge))>eps)continue;let area=1;for(const d of [0,1,2])if(d!==axis)area*=Math.max(0,Math.min(bb[d+3],q[d+3])-Math.max(bb[d],q[d]));if(area>eps)contacts.push({axis,sign,at:n,material:part.material,area});}
 }
 records.push({at,facing:c.facing,contacts,verticalContact:contacts.some(x=>x.axis===1),solidContact:contacts.length>0});
 }
 return {id:b.id,flags:issues.length,uniqueWindows:unique.length,comparisons,records,verticalWitnesses:records.filter(x=>x.verticalContact).length,anySolidContact:records.filter(x=>x.solidContact).length,uncontacted:records.filter(x=>!x.solidContact).map(x=>x.at),nativeMountApproved:false};
}
