// Builder 5 isolated static paired-door authority candidate. No live registry, world or save writes.
import {planBuilderCExteriorDoorOverlay} from '../builder-c-bastions/session6-exterior-doors.mjs';
import {planInteriorPairs,transitionPair} from '../builder-c-bastions/session7-interior-doors.mjs';
const OWNED=new Set(["r2:tailor:desert:small:02","r2:market-square:mountain:small:03","r2:butcher:mountain:large:01","r2:jeweler:desert:small:02","r2:tailor:temperate:medium:02","r2:butcher:snow:large:03","r2:jeweler:mountain:medium:02","r2:market-square:temperate:small:03","r2:butcher:mountain:small:03","r2:jeweler:enchanted-forest:small:04","r2:butcher:temperate:large:01","r2:tailor:enchanted-forest:large:02","r2:theater:mountain:small:03"]);
const freeze=v=>{if(v&&typeof v==='object'&&!Object.isFrozen(v)){for(const x of Object.values(v))freeze(x);Object.freeze(v);}return v;};
const aabb=b=>Array.isArray(b)&&b.length===6&&b.every(Number.isFinite)&&[0,1,2].every(i=>b[i]<b[i+3]);
const exact=(o,keys)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
export function buildBuilder5LineageDoorController(bp,spec,api,version){
 if(!OWNED.has(bp?.id)||typeof version!=='string'||!/^[a-f0-9]{40}$/.test(version))throw Error('unassigned lineage or missing exact version');
 const ext=planBuilderCExteriorDoorOverlay(bp,api),interior=planInteriorPairs(bp,spec,api);
 if(!ext.openClear||!ext.closedBlocks||ext.largestClosedProjectedGap>=.56||interior.unresolved.length)throw Error('unqualified static door geometry');
 const boxes=(panels,open)=>panels.flatMap(p=>api.resolvePack2BuilderAsset(p.symbol,p.rotation,{open}).shape.boxes.map(b=>b.map((v,i)=>v+p.at[i%3])));
 const pairs=freeze([{id:'exterior',panels:ext.leaves,closed:boxes(ext.leaves,false),opened:boxes(ext.leaves,true),sweep:ext.sweep},...interior.pairs.map(p=>({id:'interior:'+p.id,panels:p.panels,closed:p.closed,opened:p.opened,sweep:p.sweep}))]);
 const ids=pairs.map(p=>p.id),by=new Map(pairs.map(p=>[p.id,p])),panelCells=pairs.flatMap(p=>p.panels.map(x=>x.at.join(',')));
 if(new Set(ids).size!==ids.length||new Set(panelCells).size!==panelCells.length||pairs.some(p=>p.panels.length!==4||p.closed.length!==12||p.opened.length!==12||!aabb(p.sweep)))throw Error('invalid or overlapping assembly');
 const snapshot=(revision,open)=>freeze({schema:'mythwrought.builder5.paired-door-static.v1',id:bp.id,version,revision,open:Object.fromEntries(ids.map(id=>[id,open[id]]))});
 const initial=()=>snapshot(0,Object.fromEntries(ids.map(id=>[id,false])));
 const restore=s=>{if(!exact(s,['schema','id','version','revision','open'])||s.schema!=='mythwrought.builder5.paired-door-static.v1'||s.id!==bp.id||s.version!==version||!Number.isSafeInteger(s.revision)||s.revision<0||!exact(s.open,ids)||ids.some(id=>typeof s.open[id]!=='boolean'))throw Error('invalid or stale sidecar');return snapshot(s.revision,s.open);};
 const transition=(s,expectedRevision,changes,bodies=[])=>{
  let current;try{current=restore(s);}catch(e){return {ok:false,state:s,reason:'invalid snapshot'};}
  const deny=reason=>({ok:false,state:current,reason});
  if(expectedRevision!==current.revision||current.revision===Number.MAX_SAFE_INTEGER)return deny('stale or exhausted revision');
  if(!Array.isArray(changes)||!changes.length||changes.length>ids.length||!Array.isArray(bodies)||bodies.some(b=>!aabb(b)))return deny('invalid batch or body');
  const seen=new Set(),next={...current.open};for(const c of changes){if(!exact(c,['id','open'])||!by.has(c.id)||seen.has(c.id)||typeof c.open!=='boolean')return deny('unknown duplicate or invalid pair');seen.add(c.id);const p=by.get(c.id);const result=transitionPair(p,{open:current.open[c.id]},c.open,bodies);if(!result.ok)return deny(result.reason);next[c.id]=c.open;}
  return {ok:true,state:snapshot(current.revision+1,next)};
 };
 const collision=s=>{const x=restore(s);return pairs.flatMap(p=>x.open[p.id]?p.opened:p.closed).map(b=>[...b]);};
 return Object.freeze({id:bp.id,version,pairs,initial,restore,transition,collision,continuousHingeQualified:false,liveMounted:false,worldWrites:false});
}
