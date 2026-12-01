// HB6 S47 exact older source lineage repairs, no quota or shared source changes.
import {getHearthsSession45WallSuccessors} from './session45-wall-extensions.mjs';
import {auditHearthsServiceBearing} from './session24-bearing.mjs';
import {pack4BuilderPlacement} from '../../block-packs/pack-4/builder-handoff.mjs';
export const S47_SERVICE_ROOTS={
  "r1:fishing-lodge:desert:large:003": [
    [
      52,
      12,
      32
    ],
    [
      58,
      13,
      13
    ],
    [
      52,
      14,
      16
    ],
    [
      25,
      12,
      33
    ],
    [
      51,
      12,
      28
    ]
  ],
  "r1:farm-barn:desert:large:003": [
    [
      28,
      13,
      37
    ],
    [
      34,
      13,
      37
    ],
    [
      40,
      12,
      46
    ],
    [
      55,
      12,
      35
    ],
    [
      38,
      12,
      35
    ],
    [
      13,
      10,
      14
    ],
    [
      46,
      12,
      36
    ],
    [
      28,
      13,
      23
    ],
    [
      30,
      13,
      47
    ],
    [
      33,
      13,
      24
    ],
    [
      28,
      13,
      11
    ],
    [
      32,
      13,
      13
    ],
    [
      49,
      11,
      45
    ],
    [
      14,
      9,
      45
    ]
  ],
  "r1:bathhouse:desert:large:003": [
    [
      44,
      15,
      18
    ],
    [
      52,
      15,
      18
    ],
    [
      42,
      11,
      30
    ],
    [
      13,
      12,
      23
    ],
    [
      10,
      13,
      14
    ],
    [
      49,
      11,
      35
    ],
    [
      20,
      11,
      34
    ],
    [
      28,
      8,
      45
    ],
    [
      25,
      11,
      35
    ]
  ]
};
function repair(b,audit,placement,fixed=null){
 const key=p=>p.join(","),dirs=[[1,0],[-1,0],[0,1],[0,-1]],near=([x,y,z])=>dirs.map(([dx,dz])=>[x+dx,y,z+dz]),inside=(p,r)=>p.every((v,i)=>v>=r.min[i]&&v<r.max[i]),solid=p=>p?.occupancy?.kind==="full-cell"&&["foundation","wall","partition","support"].includes(p.role),score=a=>a.unreachable.length+a.beyond5.length,shift=(a,p)=>a.map((v,i)=>v+p[i%3]),over=(a,b)=>[0,1,2].every(i=>Math.min(a[i+3],b[i+3])-Math.max(a[i],b[i])>1e-7);
 const original=b,before=audit(b),deck=b.placements.filter(p=>p.roofBacking),backing=new Set(deck.map(p=>key(p.at))),fixture=b.placements.filter(p=>p.asset.startsWith("pack4:")).flatMap(p=>{const q=placement(p);return [...q.physical.collision,...q.physical.visible.map(x=>x.bounds)].map(bb=>shift(bb,p.at))}),portalGuard=new Set(b.portals.flatMap(p=>[p.at,...near(p.at)]).map(key));let after=before,plans=[],checks=0,trial=0,portalChecks=0,loss=0;
 function floorOK(walk,map){const set=new Set(walk.map(key)),seen=new Set(),q=[walk[0]];for(let i=0;i<q.length;i++){const p=q[i],k=key(p);if(!set.has(k)||seen.has(k))continue;seen.add(k);q.push(...near(p))}if(seen.size!==set.size||!b.rooms.every(r=>walk.some(p=>inside(p,r))))return false;for(const p of b.portals){const [x,y,z]=p.at,to=b.rooms.find(r=>r.id===p.to),from=b.rooms.find(r=>r.id===p.from);if(!set.has(key(p.at))||!dirs.some(([dx,dz])=>{const a=[x-dx,y,z-dz],c=[x+dx,y,z+dz];return set.has(key(c))&&inside(c,to)&&(from?set.has(key(a))&&inside(a,from):!map.has(key([a[0],0,a[2]])))}))return false}return true}
 for(let step=0;step<24&&score(after);step++){const map=new Map(b.placements.map(p=>[key(p.at),p])),walk=new Set(b.walkable.map(key)),bad=new Set([...after.unreachable,...after.beyond5].map(key)),candidates=[];
 for(const p of deck){const [x,y,z]=p.at,base=[x,1,z],k=key(base);if(portalGuard.has(k)||map.get(key([x,0,z]))?.role!=="foundation")continue;let cells=[],ok=true;for(let j=1;j<y;j++){const at=[x,j,z],q=map.get(key(at));if(q&&!solid(q)){ok=false;break}if(!q)cells.push({at,role:"support",asset:"live:wood",orientation:"none",occupancy:{kind:"full-cell",bounds:[0,0,0,1,1,1]},groundedPost:true,bearingSuccessor:"HB6-S47-verified-root"})}if(!ok||!cells.length)continue;const seen=new Set([key(p.at)]),q=[{at:p.at,d:0}];let gain=0;for(let i=0;i<q.length;i++){const a=q[i];if(bad.has(key(a.at)))gain++;if(a.d===5)continue;for(const v of near(a.at)){const k=key(v);if(backing.has(k)&&!seen.has(k)){seen.add(k);q.push({at:v,d:a.d+1})}}}if(gain)candidates.push({at:p.at,cells,gain,loss:walk.has(k)?1:0})}
 candidates.sort((a,c)=>c.gain-a.gain||a.loss-c.loss||a.cells.length-c.cells.length||a.at[0]-c.at[0]||a.at[2]-c.at[2]);let chosen=false;for(const c of candidates){if(fixed&&key(c.at)!==key(fixed[step]))continue;let safe=true;for(const p of c.cells){const bb=[...p.at,...p.at.map(v=>v+1)];for(const f of fixture){trial++;if(over(bb,f)){safe=false;break}}if(!safe)break}if(!safe)continue;const w=b.walkable.filter(p=>key(p)!==key([c.at[0],1,c.at[2]]));if(!floorOK(w,map))continue;const next={...b,placements:[...b.placements,...c.cells],walkable:w},result=audit(next);if(score(result)>=score(after)||result.unreachable.length>after.unreachable.length||result.groundedPosts!==result.postCells)continue;checks+=c.cells.length*fixture.length;portalChecks+=b.portals.length;loss+=c.loss;plans.push(c.at);b=next;after=result;chosen=true;break}if(!chosen)break}
 return {id:b.id,original,effective:b,before,after,plans,checks,trial,portalChecks,loss,quotaDelta:0}
}
export function getHearthsSession47ServiceSuccessors(){return getHearthsSession45WallSuccessors().filter(s=>Object.hasOwn(S47_SERVICE_ROOTS,s.id)).map(s=>{const q=repair(s.effective,auditHearthsServiceBearing,pack4BuilderPlacement,S47_SERVICE_ROOTS[s.id]);if(q.plans.length!==S47_SERVICE_ROOTS[s.id].length)throw Error('S47 fixed plan incomplete');return q;});}
