// Builder 4 S05: reconstruct exact standard lineages, then freeze new physically checked roots.
import {getHearthsSession33Services} from '../builder-b-hearths/session33-services.mjs';
import {getHearthsSession29Services} from '../builder-b-hearths/session29-services.mjs';
import {getHearthsSession28Services} from '../builder-b-hearths/session28-services.mjs';
import {getHearthsSession22Services} from '../builder-b-hearths/session22-services.mjs';
import {reinforceHearthsServiceBearing,auditHearthsServiceBearing} from '../builder-b-hearths/session24-bearing.mjs';
import {pack4BuilderPlacement} from '../../block-packs/pack-4/builder-handoff.mjs';
export const S05_SERVICE_PLANS=[
  {
    "id": "r1:fishing-lodge:mountain:small:002",
    "session": 33,
    "baseline": [
      [
        74,
        101,
        12
      ],
      [
        0,
        39,
        20
      ],
      [
        0,
        20,
        26
      ]
    ],
    "after": [
      0,
      0,
      34
    ],
    "plans": [
      [
        3,
        8,
        17
      ],
      [
        17,
        8,
        17
      ],
      [
        5,
        8,
        27
      ],
      [
        8,
        7,
        33
      ],
      [
        19,
        11,
        11
      ],
      [
        34,
        11,
        11
      ],
      [
        23,
        7,
        3
      ],
      [
        23,
        7,
        28
      ]
    ],
    "cells": 20,
    "checks": 8040,
    "portalChecks": 48,
    "loss": 0
  },
  {
    "id": "r1:greenhouse:snow:medium:003",
    "session": 29,
    "baseline": [
      [
        191,
        366,
        16
      ],
      [
        6,
        293,
        24
      ],
      [
        6,
        109,
        32
      ],
      [
        0,
        45,
        40
      ],
      [
        0,
        26,
        48
      ]
    ],
    "after": [
      0,
      0,
      59
    ],
    "plans": [
      [
        2,
        7,
        29
      ],
      [
        14,
        7,
        35
      ],
      [
        5,
        9,
        18
      ],
      [
        45,
        9,
        23
      ],
      [
        5,
        11,
        2
      ],
      [
        45,
        12,
        33
      ],
      [
        15,
        9,
        28
      ],
      [
        27,
        11,
        10
      ],
      [
        6,
        11,
        15
      ],
      [
        15,
        11,
        2
      ],
      [
        40,
        12,
        43
      ]
    ],
    "cells": 44,
    "checks": 24596,
    "portalChecks": 99,
    "loss": 0
  },
  {
    "id": "r1:greenhouse:desert:large:003",
    "session": 28,
    "baseline": [
      [
        196,
        1184,
        16
      ],
      [
        3,
        978,
        24
      ],
      [
        3,
        643,
        32
      ],
      [
        3,
        376,
        40
      ],
      [
        3,
        222,
        48
      ]
    ],
    "after": [
      3,
      18,
      72
    ],
    "plans": [
      [
        56,
        10,
        48
      ],
      [
        46,
        11,
        7
      ],
      [
        59,
        10,
        40
      ],
      [
        3,
        10,
        37
      ],
      [
        4,
        12,
        3
      ],
      [
        19,
        10,
        32
      ],
      [
        20,
        10,
        46
      ],
      [
        30,
        10,
        32
      ],
      [
        31,
        10,
        46
      ],
      [
        50,
        12,
        13
      ],
      [
        9,
        13,
        9
      ],
      [
        9,
        10,
        46
      ],
      [
        49,
        10,
        31
      ],
      [
        18,
        12,
        9
      ],
      [
        53,
        11,
        39
      ],
      [
        59,
        11,
        8
      ],
      [
        18,
        12,
        25
      ],
      [
        10,
        11,
        39
      ],
      [
        54,
        11,
        28
      ],
      [
        41,
        10,
        30
      ],
      [
        42,
        10,
        48
      ],
      [
        9,
        13,
        16
      ],
      [
        19,
        8,
        12
      ],
      [
        27,
        8,
        22
      ]
    ],
    "cells": 171,
    "checks": 102429,
    "portalChecks": 192,
    "loss": 12
  },
  {
    "id": "r1:fishing-lodge:desert:medium:004",
    "session": 22,
    "baseline": [
      [
        84,
        851,
        12
      ],
      [
        84,
        504,
        20
      ],
      [
        40,
        251,
        28
      ],
      [
        0,
        155,
        36
      ],
      [
        0,
        82,
        44
      ],
      [
        0,
        36,
        52
      ]
    ],
    "after": [
      0,
      0,
      67
    ],
    "plans": [
      [
        13,
        8,
        1
      ],
      [
        47,
        11,
        28
      ],
      [
        35,
        12,
        20
      ],
      [
        10,
        7,
        42
      ],
      [
        2,
        11,
        14
      ],
      [
        37,
        11,
        24
      ],
      [
        2,
        7,
        31
      ],
      [
        15,
        7,
        31
      ],
      [
        46,
        10,
        42
      ],
      [
        16,
        11,
        28
      ],
      [
        31,
        10,
        37
      ],
      [
        51,
        10,
        29
      ],
      [
        28,
        11,
        28
      ],
      [
        47,
        11,
        14
      ],
      [
        36,
        11,
        34
      ]
    ],
    "cells": 74,
    "checks": 35816,
    "portalChecks": 105,
    "loss": 3
  }
];
const sources={33:getHearthsSession33Services,29:getHearthsSession29Services,28:getHearthsSession28Services,22:getHearthsSession22Services};
function repair(b,audit,placement,fixed=null,marker='B4-S01-verified-root'){
 const key=p=>p.join(","),dirs=[[1,0],[-1,0],[0,1],[0,-1]],near=([x,y,z])=>dirs.map(([dx,dz])=>[x+dx,y,z+dz]),inside=(p,r)=>p.every((v,i)=>v>=r.min[i]&&v<r.max[i]),solid=p=>p?.occupancy?.kind==="full-cell"&&["foundation","wall","partition","support"].includes(p.role),score=a=>a.unreachable.length+a.beyond5.length,shift=(a,p)=>a.map((v,i)=>v+p[i%3]),over=(a,b)=>[0,1,2].every(i=>Math.min(a[i+3],b[i+3])-Math.max(a[i],b[i])>1e-7);
 const original=b,before=audit(b),deck=b.placements.filter(p=>p.roofBacking),backing=new Set(deck.map(p=>key(p.at))),fixture=b.placements.filter(p=>p.asset.startsWith("pack4:")).flatMap(p=>{const q=placement(p);return [...q.physical.collision,...q.physical.visible.map(x=>x.bounds)].map(bb=>shift(bb,p.at))}),portalGuard=new Set(b.portals.flatMap(p=>[p.at,...near(p.at)]).map(key));let after=before,plans=[],checks=0,trial=0,portalChecks=0,loss=0;
 function floorOK(walk,map){const set=new Set(walk.map(key)),seen=new Set(),q=[walk[0]];for(let i=0;i<q.length;i++){const p=q[i],k=key(p);if(!set.has(k)||seen.has(k))continue;seen.add(k);q.push(...near(p))}if(seen.size!==set.size||!b.rooms.every(r=>walk.some(p=>inside(p,r))))return false;for(const p of b.portals){const [x,y,z]=p.at,to=b.rooms.find(r=>r.id===p.to),from=b.rooms.find(r=>r.id===p.from);if(!set.has(key(p.at))||!dirs.some(([dx,dz])=>{const a=[x-dx,y,z-dz],c=[x+dx,y,z+dz];return set.has(key(c))&&inside(c,to)&&(from?set.has(key(a))&&inside(a,from):!map.has(key([a[0],0,a[2]])))}))return false}return true}
 for(let step=0;step<(fixed?fixed.length:24)&&score(after);step++){const map=new Map(b.placements.map(p=>[key(p.at),p])),walk=new Set(b.walkable.map(key)),bad=new Set([...after.unreachable,...after.beyond5].map(key)),candidates=[];
 for(const p of deck){const [x,y,z]=p.at,base=[x,1,z],k=key(base);if(portalGuard.has(k)||map.get(key([x,0,z]))?.role!=="foundation")continue;let cells=[],ok=true;for(let j=1;j<y;j++){const at=[x,j,z],q=map.get(key(at));if(q&&!solid(q)){ok=false;break}if(!q)cells.push({at,role:"support",asset:"live:wood",orientation:"none",occupancy:{kind:"full-cell",bounds:[0,0,0,1,1,1]},groundedPost:true,bearingSuccessor:marker})}if(!ok||!cells.length)continue;const seen=new Set([key(p.at)]),q=[{at:p.at,d:0}];let gain=0;for(let i=0;i<q.length;i++){const a=q[i];if(bad.has(key(a.at)))gain++;if(a.d===5)continue;for(const v of near(a.at)){const k=key(v);if(backing.has(k)&&!seen.has(k)){seen.add(k);q.push({at:v,d:a.d+1})}}}if(gain)candidates.push({at:p.at,cells,gain,loss:walk.has(k)?1:0})}
 candidates.sort((a,c)=>c.gain-a.gain||a.loss-c.loss||a.cells.length-c.cells.length||a.at[0]-c.at[0]||a.at[2]-c.at[2]);let chosen=false;for(const c of candidates){if(fixed&&key(c.at)!==key(fixed[step]))continue;let safe=true;for(const p of c.cells){const bb=[...p.at,...p.at.map(v=>v+1)];for(const f of fixture){trial++;if(over(bb,f)){safe=false;break}}if(!safe)break}if(!safe)continue;const w=b.walkable.filter(p=>key(p)!==key([c.at[0],1,c.at[2]]));if(!floorOK(w,map))continue;const next={...b,placements:[...b.placements,...c.cells],walkable:w},result=audit(next);if(score(result)>=score(after)||result.unreachable.length>after.unreachable.length||result.groundedPosts!==result.postCells)continue;checks+=c.cells.length*fixture.length;portalChecks+=b.portals.length;loss+=c.loss;plans.push(c.at);b=next;after=result;chosen=true;break}if(!chosen)break}
 return {id:b.id,original,effective:b,before,after,plans,checks,trial,portalChecks,loss,quotaDelta:0}
}

export function getBuilder4Session05ServiceSuccessors(){const score=x=>[x.unreachable.length,x.beyond5.length,x.groundedRoots];return S05_SERVICE_PLANS.map(row=>{let b=sources[row.session]().find(x=>x.id===row.id);let prior=[score(auditHearthsServiceBearing(b))];for(let i=1;i<row.baseline.length;i++){const n=reinforceHearthsServiceBearing(b);b=n.effective;prior.push(score(n.after));}if(JSON.stringify(prior)!==JSON.stringify(row.baseline))throw Error('prior lineage mismatch '+row.id);const n=repair(b,auditHearthsServiceBearing,pack4BuilderPlacement,row.plans,'B4-S05-verified-root');if(JSON.stringify(score(n.after))!==JSON.stringify(row.after)||n.plans.length!==row.plans.length)throw Error('fixed successor mismatch '+row.id);return n;});}
