// S78 additive successor derived from AW S64 blob cb77d16f22b2e4ac6cdc03915d5eb6f5ae77ea42.
// Dependency injection binds the exact original modules, not a copied world.
export function createRestorableFoldedController(deps){
 const {foldedPrimaryOverlay57,foldedCombined59,sealedOverlay63,auditFoldedStage63,entranceBoundary63,foldedBody59,ray59,sweep59,foldedReach59,puzzleStart22,puzzleStep22,deviceTrial23,supportedStairRoute54,foldedCompleteOverlay63,shortcutGateWitness64}=deps;
 if(![foldedPrimaryOverlay57,foldedCombined59,sealedOverlay63,auditFoldedStage63,entranceBoundary63,foldedBody59,ray59,sweep59,foldedReach59,puzzleStart22,puzzleStep22,deviceTrial23,supportedStairRoute54,foldedCompleteOverlay63,shortcutGateWitness64].every(f=>typeof f==='function'))throw Error('Missing original AW dependencies');
const LIMIT=2097152,SECTION=884736,AIR='aw:air',freeze=Object.freeze,key=(x,y,z)=>[x,y,z].join(','),section=v=>key(Math.floor(v.x/16),Math.floor(v.y/16),Math.floor(v.z/16)),same=(a,b)=>!!a&&!!b&&['x','y','z'].every(k=>a[k]===b[k]),finite=v=>v&&['x','y','z'].every(k=>Number.isFinite(v[k])),center=v=>({x:v.x+.5,y:v.y,z:v.z+.5}),claims=new WeakMap();
function stage64(w,p,branches,archive,expansions,vertical,shortcuts,seal,byteCap,sectionCap,initialStage=0){
 let current=null,revision=initialStage,pending=null;
 const snapshot=()=>freeze({revision,bytes:current?.bytes??0,sections:freeze([...(current?.sizes??[])].map(([id,bytes])=>freeze({id,bytes})))});
 function prepare(expected,primary,open,returns=[]){
 if(expected!==revision||pending)return null;const view=foldedCompleteOverlay63(w,p,branches,archive,expansions,vertical,shortcuts,seal,{experimental:true,primary,open,returns});if(!view)return null;
 const palette=[...new Set(view.changes.flatMap(v=>[v.old,v.material]))].sort(),sizes=new Map(),seen=new Set();if(palette.length>65536)return null;
 for(const c of view.changes){const k=key(c.x,c.y,c.z);if(seen.has(k)||![c.x,c.y,c.z].every(Number.isSafeInteger)||c.y<-210||c.y>256||w.cell(c.x,c.y,c.z)!==c.old)return null;seen.add(k);const id=section(c);sizes.set(id,(sizes.get(id)??0)+6);}
 const bytes=view.changes.length*6+palette.reduce((n,v)=>n+2*v.length,0),peakBytes=bytes+(current?.bytes??0);if(peakBytes>byteCap)return null;
 const maxSection=Math.max(0,...[...new Set([...sizes.keys(),...(current?.sizes.keys()??[])])].map(id=>(sizes.get(id)??0)+(current?.sizes.get(id)??0)));if(maxSection>sectionCap)return null;
 const lookup=new Map(palette.map((v,i)=>[v,i])),buffers=new Map([...sizes].map(([id,n])=>[id,new Uint16Array(n/2)])),offsets=new Map();
 for(const c of view.changes){const id=section(c),i=offsets.get(id)??0,local=(c.x-Math.floor(c.x/16)*16)+16*(c.y-Math.floor(c.y/16)*16)+256*(c.z-Math.floor(c.z/16)*16);buffers.get(id).set([local,lookup.get(c.old),lookup.get(c.material)],i);offsets.set(id,i+3);}
 pending={bytes,sizes,palette:freeze(palette),buffers};return freeze({peakBytes,maxSection,stageRevision:revision+1});
 }
 function inspect(expected){if(expected!==revision||!current||pending)return null;return freeze({palette:current.palette,buffers:freeze([...current.buffers].map(([id,data])=>freeze({id,data:data.slice()})))});}
 return freeze({snapshot,prepare,inspect,publish(){if(!pending)return false;current=pending;pending=null;revision++;return true;},discard(){pending=null;},release(){pending=null;current=null;revision++;}});
}
function supportedGate(read,g,a,b){return same(a,b)===false&&supportedStairRoute54(read,[a,g,b]);}
// Exact local branch crossings use three consecutive same-level route cells.
// At .6x1.8, the centered straight sweep occupies only these columns.
function gateWitness(before,after,route,gate){
 const j=route.findIndex(v=>same(v,gate[0]));if(j<1||j>=route.length-1)return null;
 const a=route[j-1],g=route[j],b=route[j+1];if(a.y!==g.y||b.y!==g.y||Math.abs(a.x-b.x)+Math.abs(a.z-b.z)!==2||a.x!==b.x&&a.z!==b.z||!supportedGate(after.cell,g,a,b)||supportedGate(before.cell,g,a,b))return null;
 return {start:center(a),end:center(b)};
}
const boundedId=v=>typeof v==='string'&&v.length>0&&v.length<=512;
const nonnegative=v=>Number.isSafeInteger(v)&&v>=0;
function validIdentity(q){return q&&boundedId(q.profileId)&&boundedId(q.generationId)&&boundedId(q.residencyId)&&nonnegative(q.terrainEpoch);}
function validHost(h,id,site){return !!h&&h.dimension==='aetherwilds_v1'&&h.siteId===site&&h.resident===true&&h.ownerActive===true&&h.profileId===id.profileId&&h.generationId===id.generationId&&h.residencyId===id.residencyId&&h.terrainEpoch===id.terrainEpoch&&nonnegative(h.revision)&&finite(h.player)&&Math.abs(h.player.x)<2**30&&Math.abs(h.player.z)<2**30&&h.player.y>=-209&&h.player.y<=254&&(h.lastRequestId===null||boundedId(h.lastRequestId));}
function clone(q){if(q===null||typeof q!=='object')return q;if(Array.isArray(q))return freeze(q.map(clone));return freeze(Object.fromEntries(Object.entries(q).map(([k,v])=>[k,clone(v)])));}
function projection(s){return clone({revision:s.revision,stageRevision:s.stageRevision,primary:s.primary,open:s.open,returns:s.returns,room:s.room,puzzle:s.puzzle,frontierComplete:s.frontierComplete});}
function equalProgress(a,b){if(a===b)return true;if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;const keys=Object.keys(b);return Object.keys(a).length===keys.length&&keys.every(k=>Object.hasOwn(a,k)&&(typeof b[k]==='object'?equalProgress(a[k],b[k]):a[k]===b[k]));}
function freezeEvent(e){const q={kind:e.kind,expectedRevision:e.expectedRevision,expectedStageRevision:e.expectedStageRevision};for(const k of ['gate','branch','from','to','device','position','origin','target','action','cueObserved','start','end'])if(e[k]!==undefined)q[k]=clone(e[k]);return freeze(q);}
function initialFoldedHostProgress64(revision=0){if(!nonnegative(revision)||revision>Number.MAX_SAFE_INTEGER-32)return null;const puzzle=puzzleStart22(1,revision);return puzzle?projection({revision,stageRevision:1,primary:[],open:[],returns:[],room:0,puzzle,frontierComplete:false}):null;}
function foldedHostController64(w,p,branches,archive,expansions,vertical,shortcuts,seal,{experimental=false,revision=0,byteCap=LIMIT,sectionCap=SECTION,identity,readCanonical,authorize,restore,verifyRestore}={}){
 if(!validIdentity(identity)||typeof readCanonical!=='function'||typeof authorize!=='function'||experimental!==true||!Number.isSafeInteger(revision)||revision<0||revision>Number.MAX_SAFE_INTEGER-32||!Number.isSafeInteger(byteCap)||byteCap<0||byteCap>LIMIT||!Number.isSafeInteger(sectionCap)||sectionCap<0||sectionCap>SECTION||!foldedCompleteOverlay63(w,p,branches,archive,expansions,vertical,shortcuts,seal,{experimental:true}))return null;
 const boundary=entranceBoundary63(w,p,branches,archive,expansions,vertical,shortcuts,seal,{experimental:true});if(!boundary?.safe)return null;
 const owned=claims.get(w)??new Set();if(owned.has(p.id)||owned.size>=128)return null;
 const bs=freeze([...branches]),all=freeze([...bs,archive,...expansions,...vertical]);
 let restored=null;
 if(restore!==undefined){
  try{
   if(typeof verifyRestore!=='function'||verifyRestore(restore)!==true)return null;
   restored=clone(restore.progress);
   if(!nonnegative(restored.revision)||restored.revision<revision||restored.revision>revision+18||!nonnegative(restored.stageRevision)||restored.stageRevision!==1+restored.primary.length+restored.open.length+restored.returns.length||restored.primary.some((n,i)=>n!==i)||restored.primary.length>3||restored.room!==restored.primary.length||restored.open.some((id,i)=>id!==all[i]?.id)||restored.returns.some((id,i)=>id!==shortcuts[i]?.id)||restored.open.length>8||restored.returns.length>4||restored.open.length&&restored.primary.length!==3||restored.returns.length&&restored.open.length!==8||restored.frontierComplete!==(restored.open.length===8&&restored.returns.length===4)||restored.primary.length>=2&&restored.puzzle.complete!==true)return null;
   const audit=auditFoldedStage63(w,p,bs,archive,expansions,vertical,shortcuts,seal,{experimental:true,primary:restored.primary,open:restored.open,returns:restored.returns});
   if(!audit||audit.extra.length||audit.missing.length)return null;
  }catch{return null;}
 }
 const initialStage=restored?.stageRevision??1,stage=stage64(w,p,bs,archive,expansions,vertical,shortcuts,seal,byteCap,sectionCap,initialStage-1),puzzle=puzzleStart22(1,revision),first=stage.prepare(initialStage-1,restored?.primary??[],restored?.open??[],restored?.returns??[]);if(!puzzle||!first||!stage.publish())return null;
 let closed=false,pending=null,serial=0,calling=false,current=freeze({...restored??{revision,stageRevision:1,primary:freeze([]),open:freeze([]),returns:freeze([]),room:0,puzzle,frontierComplete:false},peakBytes:first.peakBytes,maxSection:first.maxSection});
 const ident=freeze({...identity}),origin=read();if(!matches(origin,current)||origin.pending!==false||restored&&(origin.revision!==restore.revision||origin.lastRequestId!==restore.lastRequestId||verifyRestore(restore)!==true)){stage.release();return null;}owned.add(p.id);claims.set(w,owned);
 function read(){try{return clone(readCanonical());}catch{return null;}}
 function matches(host,s){return validHost(host,ident,p.id)&&equalProgress(host.progress,projection(s));}
 function stable(a,b){return a&&b&&same(a.player,b.player)&&a.revision===b.revision&&a.lastRequestId===b.lastRequestId&&a.pending===b.pending&&matches(b,current);}
 function issue(next,e,from,to,packed,host){if(!same(host.player,from)){if(packed)stage.discard();return null;}
 const oldRevision=host.revision,oldLast=host.lastRequestId,id=p.id+':host64:'+oldRevision+':'+(++serial),command=freeze({type:'request-canonical-aetherwilds-progression',id,identity:ident,siteId:p.id,expectedRevision:oldRevision,expectedProgress:projection(current),nextProgress:projection(next),event:freezeEvent(e),source:freeze({...from}),destination:freeze({...to}),requiresAtomicOwnerCommit:true});
 let allowed=false;try{calling=true;allowed=authorize(command)===true;}catch{}finally{calling=false;}
 if(!allowed||!stable(host,read())){if(packed)stage.discard();return null;}
 pending={command,next,packed,oldLast};return command;}
 return freeze({snapshot:()=>current,inspect:s=>!closed&&!pending&&!calling&&s===current?stage.inspect(s.stageRevision):null,prepare(s,e){
 if(closed||pending||calling||s!==current||s.frontierComplete||!e||e.expectedRevision!==s.revision||e.expectedStageRevision!==s.stageRevision||e.dimension!=='aetherwilds_v1'||e.resident!==true||e.pending!==false)return null;
 const host=read();if(!matches(host,s)||host.pending!==false||host.revision>=Number.MAX_SAFE_INTEGER-1||!same(host.player,e.kind==='puzzle'&&finite(e.position)?center(e.position):e.start))return null;
 if(e.kind==='puzzle'){
 if(s.room!==1||s.primary.length!==1)return null;const body=foldedBody59(w,p,s.primary),d=body?.view.devices.find(v=>v.id===e.device);
 if(!d||!same(e.position,d.approach)||!finite(e.origin)||!finite(e.target)||Math.abs(e.origin.x-d.approach.x-.5)>.3||Math.abs(e.origin.z-d.approach.z-.5)>.3||e.origin.y<d.approach.y+1||e.origin.y>d.approach.y+1.8)return null;
 const hit=ray59(body,e.origin,e.target),original=deviceTrial23(1).devices.find(v=>v.id===d.id);if(!same(hit,d.interaction)||!original||e.action!==original.action)return null;
 const actual=foldedCompleteOverlay63(w,p,bs,archive,expansions,vertical,shortcuts,seal,{experimental:true,primary:s.primary,open:s.open});if(actual.cell(hit.x,hit.y,hit.z)!==hit.material)return null;
 const puzzle=puzzleStep22(1,s.puzzle,{...e,expectedRevision:s.puzzle.revision,room:p.roomIds[1],marker:original.marker,position:original.approach,observedMaterial:actual.cell(d.approach.x,d.approach.y-1,d.approach.z)});if(!puzzle)return null;const pos=center(d.approach);return issue(freeze({...s,revision:s.revision+1,puzzle}),e,pos,pos,false,host);
 }
 let primary=s.primary,open=s.open,returns=s.returns,room=s.room,route,g;
 if(e.kind==='gate'){const i=primary.length;g=p.gates[i];if(!g||e.gate!==i||e.from!==g.from||e.to!==g.to||i===1&&!s.puzzle.complete)return null;primary=freeze([...primary,i]);room=i+1;route=p.route;g=g.cells;const reach=foldedReach59(w,p,primary);if(reach?.rooms.length!==i+2)return null;}
 else if(e.kind==='branch'){if(primary.length!==3)return null;const q=all[open.length];if(!q||e.branch!==q.id||e.from!==q.edge.from||e.to!==q.edge.to||q.parentId&&!open.includes(q.parentId))return null;open=freeze([...open,q.id]);route=q.route;g=q.gate;}
 else if(e.kind==='return'){if(primary.length!==3||open.length!==8)return null;const q=shortcuts[returns.length];if(!q||e.branch!==q.id||e.from!==q.edge.from||e.to!==q.edge.to)return null;returns=freeze([...returns,q.id]);route=q.route;g=q.gate;}else return null;
 const before=foldedCompleteOverlay63(w,p,bs,archive,expansions,vertical,shortcuts,seal,{experimental:true,primary:s.primary,open:s.open,returns:s.returns}),after=foldedCompleteOverlay63(w,p,bs,archive,expansions,vertical,shortcuts,seal,{experimental:true,primary,open,returns}),witness=before&&after&&gateWitness(before,after,route,g);
 if(!witness||!same(e.start,witness.start)||!same(e.end,witness.end))return null;
 const audit=auditFoldedStage63(w,p,bs,archive,expansions,vertical,shortcuts,seal,{experimental:true,primary,open,returns});if(!audit||audit.extra.length||audit.missing.length)return null;
 if(e.kind==='return'){const g64=shortcutGateWitness64(w,p,bs,archive,expansions,vertical,shortcuts,seal,{experimental:true,index:s.returns.length});if(!g64||!same(g64.from,witness.start)||!same(g64.to,witness.end))return null;}
 const next=stage.prepare(s.stageRevision,primary,open,returns);if(!next)return null;
 return issue(freeze({...s,revision:s.revision+1,stageRevision:s.stageRevision+1,primary,open,returns,room,frontierComplete:open.length===8&&returns.length===4,peakBytes:next.peakBytes,maxSection:next.maxSection}),e,witness.start,witness.end,true,host);
 },settle(s,command,receipt){if(closed||calling||s!==current||!pending||pending.command!==command||!receipt||receipt.id!==command.id||receipt.durable!==true||receipt.revision!==command.expectedRevision+1||receipt.outcome!=='committed')return null;
 const host=read();if(!matches(host,pending.next)||host.pending!==false||host.revision!==receipt.revision||host.lastRequestId!==command.id||!same(host.player,command.destination))return null;
 if(pending.packed&&!stage.publish())return null;current=pending.next;pending=null;return current;
 },abort(s,command,receipt){if(closed||calling||s!==current||!pending||pending.command!==command||!receipt||receipt.id!==command.id||receipt.durable!==true||receipt.outcome!=='not-committed'||receipt.revision!==command.expectedRevision)return false;
 const host=read();if(!matches(host,current)||host.pending!==false||host.revision!==command.expectedRevision||host.lastRequestId!==pending.oldLast||!same(host.player,command.source))return false;
 stage.discard();pending=null;return true;
 },pending:()=>pending?.command??null,close(s){if(closed||pending||calling||s!==current)return false;stage.release();owned.delete(p.id);closed=true;return true;}});
}

return Object.freeze({foldedHostController64,initialFoldedHostProgress64});
}
