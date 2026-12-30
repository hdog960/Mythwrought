// Exact prospective source-local fitted timber seats. Never change stock asset 61.
import {carpenterSeats} from './carpenter-seat-pins.mjs';


const key=a=>a.join(','),coord=a=>Array.isArray(a)&&a.length===3&&a.every(Number.isSafeInteger),at=(s,a)=>a.map((v,i)=>v+s.origin[i]),bytes=x=>new TextEncoder().encode(JSON.stringify(x)),sha=async x=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes(x))),v=>v.toString(16).padStart(2,'0')).join('');
const candidate=(p,s)=>s?.canonicalId===p.canonicalId&&s.sourceVersion===p.sourceVersion;
const plan=(p,s)=>candidate(p,s)&&s.turns===0&&coord(s.origin)&&key(s.origin)!==key(p.historicOrigin);
const source=(p,s)=>plan(p,s)&&s.recipeSha256===p.recipeSha256&&s.count===p.manualRows;
const profileFor=s=>carpenterSeats.find(p=>candidate(p,s));
async function bind(p,b,c,s){
 if(!plan(p,s)||b?.id!==p.producerId||b.biome!==p.biome||await sha(b)!==p.sourceVersion||await sha(c)!==p.contractSha256||c.canonicalId!==p.canonicalId||c.sourceVersion!==p.sourceVersion||await sha(p.profile)!==p.recipeSha256)throw Error('Exact carpenter source/contract/profile required');
 const cells=new Map(b.modules.flatMap(m=>m.cells.map(c=>[key(c.slice(0,3)),{cell:c,role:m.role}])));if(cells.size!==p.sourceRows)throw Error('Carpenter source count mismatch');
 for(const f of p.profile.mounts){const a=f.at,lo=[a[0],a[1]-1,a[2]],hi=[a[0],a[1]+1,a[2]],r=cells.get(key(a)),l=cells.get(key(lo)),h=cells.get(key(hi));if(r?.cell[3]!=='pack2:015'||r.role!==f.role||!l||(a[1]===2?l.cell[3]!=='pack2:013':l.cell[3]!=='pack2:015'||l.role!==f.role))throw Error('Carpenter exact timber bearing mismatch');const caps=h?.role===f.role&&h.cell[3]==='pack2:015';if(f.seat.length!==(caps?4:2))throw Error('Carpenter exact cap mismatch')}
}
async function resolve(p,catalog,s){
 if(!source(p,s))throw Error('Carpenter exact source-local reference required');
 const entry=catalog.get(p.canonicalId);if(entry?.canonicalId!==p.canonicalId||entry.sourceVersion!==p.sourceVersion||!entry.settlements?.includes(p.site))throw Error('Carpenter exact registered class required');
 const b=await catalog.loadBlueprint(p.canonicalId,{settlement:p.site,version:p.sourceVersion});await bind(p,b,entry.placement,s);
 const [{originalModuleStaticPlacements},{resolveHearthCell}]=await Promise.all([import("./settlement-materializer.mjs"),import("./hearth-materializer.mjs")]);
 const rows=originalModuleStaticPlacements(b,p.sourceVersion).filter(c=>/^pack[14]:/.test(c.asset)).map(c=>{const x=resolveHearthCell(c);return {asset:c.asset,numericId:x.numericId,at:at(s,c.at),orientation:x.orientation,...(x.variant!==null&&{variant:x.variant}),...(c.supportAt&&{supportAt:at(s,c.supportAt)})}});
 if(rows.length!==p.manualRows||new Set(rows.map(x=>key(x.at))).size!==rows.length)throw Error('Carpenter exact expanded source rows mismatch');
 return{recipeBytes:bytes(p.profile),rows};
}
const states=new WeakMap(),owners=new WeakMap(),verifiedViews=new WeakSet();
export function markCarpenterVerifiedView(view){const a=view.sources.filter(profileFor);if(a.length){if(a.length!==1||!source(profileFor(a[0]),a[0]))throw Error('Carpenter exact verified directory required');verifiedViews.add(view)}return view}
const check=(w,a,id)=>{const s=w.getPack2State?.(...a);if(!s||s.id!==id||s.rotation!==0||w.get(...a)!==id||w.base.get(...a)!==0||w.manual14Layer?.get(a)||w.pack3Runtime?.get(a)||w.pack5Layer?.cell(a))throw Error('Carpenter physical timber/floor changed');return s};
function mount(p,w,view){
 if(!verifiedViews.has(view))throw Error('Carpenter authenticated source directory required');const a=view.sources.filter(profileFor);if(a.length!==1||!source(p,a[0]))throw Error('Carpenter exact mounted source required');const s=a[0],before=owners.get(w);if(before&&JSON.stringify(before.source)!==JSON.stringify(s))throw Error('Carpenter changed mounted source owner');
 const pending=[],reserved=new Set(),mountKeys=new Set();for(const f of p.profile.mounts){const v=at(s,f.at),lo=[v[0],v[1]-1,v[2]],hi=[v[0],v[1]+1,v[2]],state=check(w,v,61),lowerId=f.at[1]===2?59:61,lower=check(w,lo,lowerId),upper=f.seat.length===4?check(w,hi,61):null;if(mountKeys.has(key(v))||states.has(state)&&states.get(state).world!==w)throw Error('Carpenter duplicate/foreign fixture owner');mountKeys.add(key(v));for(const r of [v,lo,...(upper?[hi]:[])])reserved.add(key(r));pending.push([state,{world:w,cell:v,low:lo,lowId:lowerId,lower,high:hi,upper,feet:f.seat}])}
 owners.set(w,{source:Object.freeze(structuredClone(s)),reserved});for(const [state,info]of pending)states.set(state,info);return true
}
export function reservedCarpenterFixture(w,x,y,z){return owners.get(w)?.reserved.has(key([x,y,z]))??false}
export function carpenterFeet(state,cell){const i=states.get(state);if(!i)return null;const w=i.world;if(!coord(cell)||key(cell)!==key(i.cell)||!owners.get(w)?.reserved.has(key(cell))||check(w,cell,61)!==state||check(w,i.low,i.lowId)!==i.lower||(i.upper&&check(w,i.high,61)!==i.upper))throw Error('Carpenter stale source-local fixture owner');return i.feet}
export const carpenterProfiles=Object.freeze(carpenterSeats.map(p=>Object.freeze({candidate:s=>candidate(p,s),plan:s=>plan(p,s),source:s=>source(p,s),recipe:p.recipeSha256,rows:p.manualRows,biome:p.biome,site:p.site,bind:(b,c,s)=>bind(p,b,c,s),resolve:(c,s)=>resolve(p,c,s),window:()=>false,protect:()=>false,fixture:(w,v)=>mount(p,w,v)})));
