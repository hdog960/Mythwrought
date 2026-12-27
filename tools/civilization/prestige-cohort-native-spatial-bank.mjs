import assert from'node:assert/strict';
const fields={base:'edits',pack2:'cells',manual14:'entries',pack5:'entries',pack3:'entries'},cellKey=v=>Array.isArray(v)?v.slice(0,3).join(','):v.at.join(',');
/** Combine independently signed spatial banks before creating a new combined-stage
 * receipt. Never normalize an already signed owner receipt or relax recovery. */
export function mergeNativeSpatialBank(bank,a,b){
 const key=fields[bank];assert(key,'Unknown spatial bank');const one=JSON.parse(a),two=JSON.parse(b),{[key]:aa,...h1}=one,{[key]:bb,...h2}=two;assert.deepEqual(h1,h2);assert(Array.isArray(aa)&&Array.isArray(bb));const map=new Map();for(const row of [...aa,...bb]){const k=cellKey(row);if(map.has(k)){assert(bank==='base'&&JSON.stringify(map.get(k))===JSON.stringify(row),'Cross-source collision '+k);continue;}map.set(k,row);}const rows=[...map.values()];
 // Exact native World.save() and Pack2.snapshot() use x/y/z numeric order.
 if(bank==='base'||bank==='pack2')rows.sort((a,b)=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2]);return JSON.stringify({...h1,[key]:rows});
}