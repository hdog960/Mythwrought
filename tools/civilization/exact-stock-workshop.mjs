import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {exactStockWorkshop} from '../../src/civilization/exact-stock-workshop-lineage.mjs';
const hash=b=>createHash('sha256').update(JSON.stringify(b)).digest('hex');
const key=v=>v.join(',');
function cells(b){const x=new Set();for(const m of b.modules)for(const c of m.cells){const k=key(c.slice(0,3));assert(!x.has(k),'Overlapping source cells');x.add(k);}return x;}
export function deriveStockWorkshop(id,b){
 const r=exactStockWorkshop(id);assert(r&&b.id===id&&hash(b)===r.old,'Wrong exact stock workshop predecessor');
 const n=structuredClone(b),byId=new Map(n.modules.map(m=>[m.id,m])),occupied=cells(n);
 for(const c of r.changes){const row=byId.get(c.module)?.cells[c.row];assert(row&&key(row.slice(0,3))===key(c.at)&&row[3]===c.from,'Wrong exact stock workshop row');row[3]=c.to;}
 for(const c of [...r.additions,...r.braces]){const m=byId.get(c.module);assert(m?.cells.length===c.row&&!occupied.has(key(c.at)),'Wrong exact stock workshop append');assert(c.at.every((v,i)=>Number.isInteger(v)&&v>=0&&v<[n.envelope.width,n.envelope.height,n.envelope.depth][i]),'Out of bounds');m.cells.push([...c.at,c.to]);occupied.add(key(c.at));}
 for(const s of r.stock){const old=b.modules.find(m=>m.id===s.module).cells[s.row],next=byId.get(s.module).cells[s.row];assert.deepEqual(next,old);assert.equal(next[3],s.asset);}
 assert.equal(hash(n),r.next,'Wrong exact stock workshop successor');return n;
}
export function requireStockWorkshopSuccessor(id,blueprint,contract){
 const r=exactStockWorkshop(id);assert(r&&blueprint.id===id&&contract.canonicalId===id&&contract.sourceVersion===r.next&&hash(blueprint)===r.next&&hash(contract)===r.contract,'Wrong stock workshop successor or contract');return r;
}
