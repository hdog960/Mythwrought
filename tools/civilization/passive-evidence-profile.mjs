import {createHash} from 'node:crypto';
const sourceFingerprint=source=>createHash('sha256').update(JSON.stringify(source)).digest('hex');
import assert from 'node:assert/strict';
import {deepPairedRecess} from '../../src/civilization/deep-paired-recess.mjs';

/** Classifies only supported evidence shapes; this is never role or placement approval. */
export function passiveEvidenceProfile(source,producer){
 const direct=producer==='frozen-builder',canonicalId=source?.id;
 assert(typeof canonicalId==='string'&&Array.isArray(source.portals)&&Array.isArray(source.walkable));
 const sourceVersion=sourceFingerprint(source);
const historicLighthouse = canonicalId==='r1:lighthouse:temperate:small:003' &&
  sourceVersion==='6214b023dae640b7d180c1300e66307cad8ff65eb4db0c380792745d60938d99';
const currentLighthouse = direct && !historicLighthouse &&
  /^r1:lighthouse:[a-z-]+:(small|medium|large):\d+$/.test(canonicalId) && source.category==='lighthouse';
const lighthouse = historicLighthouse || currentLighthouse;
const winter = canonicalId==='r1:greenhouse:snow:small:001' &&
  sourceVersion==='8d236275eadd1806e2bf26b5ec3f353c0e900ebde3e54871329a5e0f2155c1cd';
const gallery = canonicalId==='r1:greenhouse:temperate:medium:001' &&
  sourceVersion==='e7b8a749e04d4b8344d59722b3dd0a03d3fc40ba5a746dcc585f4df7270251b8';
// Direct intake supplies bytes, never a passive role. The two-cell recess
// and original display fixtures require the same checks at both sites.
const nursery = canonicalId==='r1:greenhouse:temperate:small:001' &&
  sourceVersion==='eb32ec0b9551af608e0382010c1f87068ecdf63938fbce1c0965aa0f3dd9875d';
const alder = canonicalId==='r1:greenhouse:temperate:small:002' &&
  sourceVersion==='823b136d364c2e70677e727262ab9feeca70e4e43971ba9e07a0ee253a3bf756';
const keystone = canonicalId==='r1:greenhouse:mountain:small:001' &&
  sourceVersion==='1cc1a21af2b9ac7fef28f5cda5c8cc0027a92b284bb567b05204744989dade8b';
const talus = canonicalId==='r1:greenhouse:mountain:medium:001' &&
  sourceVersion==='0d065a4743ce0f9759fba298ddc35bbeea9b75fde6f438b46d86ca48c7ae969f';
const mountainDisplay = keystone || talus;
const paired = direct && Boolean(deepPairedRecess(source));
// A single witness is archival only. A pair must go through both
// complete site checks, including their own session and photograph digests.
assert.equal(direct,lighthouse || nursery || alder || mountainDisplay || paired,'No existing passive receipt profile for this frozen source');
const recessed = winter || gallery || nursery || alder || mountainDisplay;
 const doors=source.portals.filter(p=>p.from==='outside');
 assert.equal(doors.length,1,'Passive review needs exactly one authored outside portal');
 const roomId=paired ? doors[0].to : talus ? 'descending-glazed-plant-wing' : keystone ? 'rear-left-coldframe-drying-turn' : alder ? 'low-west-shade-appendix' : nursery ? 'front-moss-glass-gallery' : gallery ? 'west-shaded-plant-wing' : winter ? 'rear-stem-winter-growing-nave' : 'potting-workroom';
 const authoredRoom=lighthouse?source.architecturalIdentity?.beaconRoom:source.rooms?.find(r=>r.id===roomId);
 assert(authoredRoom,'Passive receipt target room is missing from source');
 return {historicLighthouse,currentLighthouse,lighthouse,paired,winter,gallery,nursery,alder,keystone,talus,
   mountainDisplay,recessed,roomId,authoredRoom,doors,sourceVersion};
}

/** Compile only the declaration/receipt obligations that can be known before terrain exists. */
export function compilePassiveAccess(source,profile){
 const {doors,paired,lighthouse,authoredRoom,recessed,alder,nursery}=profile;
 const internal=source.portals.filter(p=>p.from!=='outside');
 const exhibits=recessed&&!paired?source.placements.filter(p=>alder?p.asset==='pack4:059':
   p.purpose&&(p.role==='furnishing'||nursery&&p.purpose==='timber-trim-source-candidate')):[];
 return {browserPortals:paired?doors:source.portals,indoorBrowserPortals:paired?[]:internal,
   nativeInterior:paired?internal:[],declaredAdjacent:exhibits.map(p=>p.at), room:authoredRoom,
   defaultEnd:[doors[0].at[0]+.5,1,doors[0].at[2]+1.5],lighthouse};
}

/** This is a declaration check, never substitutes for the installed movement witness. */
export function preflightPassiveStops(source, profile, stops) {
 assert(!profile.lighthouse,'Use the scoped lighthouse receiver and launcher');
 assert(source.category==='greenhouse'&&source.portals.every(p=>p.passable===true&&p.at[1]===1),
   'Passive greenhouse requires its actual passable authored portals');
 assert(source.placements.every(p=>!p.operational&&!p.workingMechanics),'Functional source needs its own service receiver');
 const plan=compilePassiveAccess(source,profile), walkable=new Set(source.walkable.map(p=>p.join()));
 assert(Array.isArray(stops)&&stops.length<=32&&stops.every(p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite)&&
   walkable.has(p.map(Math.floor).join())),'Browser stops must be authored walkable floor');
 const points=new Set(stops.map(p=>p.map(Math.floor).join()));
 const anchor=plan.defaultEnd.map(Math.floor);
 if(walkable.has(anchor.join()))points.add(anchor.join());
 const missing=plan.indoorBrowserPortals.filter(p=>!points.has(p.at.join()));
 assert(!missing.length,'Missing planned browser stop at authored portal '+missing.map(p=>p.at.join()).join(';'));
 for(const [x,y,z] of plan.declaredAdjacent)assert(stops.some(([a,b,c])=>
   Math.abs(Math.floor(a)-x)+Math.abs(Math.floor(c)-z)===1&&b===y),
   'Missing planned browser approach to authored display '+[x,y,z].join());
 const end=stops.at(-1)??plan.defaultEnd;
 assert([plan.room.min,plan.room.max].every(a=>a?.length===3)&&
  end.every((v,i)=>v>=plan.room.min[i]&&v<plan.room.max[i]),'Planned browser path does not end inside the authored receipt room');
 return {receiptRoom:profile.roomId,browserInteriorPortals:plan.indoorBrowserPortals.map(p=>p.at),
   requireSupplementalStockNativeInterior:plan.nativeInterior.map(p=>({from:p.from,to:p.to,at:p.at})),
   browserStops:stops.length};
}
