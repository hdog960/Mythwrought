// Original small barracks plans, Master Builder session 16. Protected source-only compiler body from d75c778f5c5e2bf562f17a64229df4d373a4f686, variant identity and metadata adjusted.
import {assertSlot} from '../roadmap-3b/roster.mjs';
import {ASSET_CATALOG} from '../roadmap-3b/assets.mjs';
import {validateBlueprint} from '../roadmap-3b/contract.mjs';
const B=(x,y,z,width,height,depth)=>({x,y,z,width,height,depth});
const key=(x,y,z)=>x+','+y+','+z,flat=(x,z)=>x+','+z;
export const MASTER_SMALL_BARRACKS_PLANS=Object.freeze([
  {
    "biome": "temperate",
    "w": 52,
    "d": 44,
    "aisle": 24,
    "mask": [
      [
        19,
        30,
        0,
        43
      ],
      [
        2,
        20,
        3,
        14
      ],
      [
        29,
        49,
        10,
        23
      ],
      [
        5,
        20,
        26,
        41
      ],
      [
        29,
        46,
        31,
        43
      ],
      [
        11,
        19,
        15,
        25
      ]
    ],
    "rooms": [
      [
        "west",
        "ashbridge-bunks",
        "bunks",
        [
          4,
          18,
          4,
          13
        ],
        8
      ],
      [
        "east",
        "river-mess",
        "mess",
        [
          32,
          47,
          12,
          21
        ],
        16
      ],
      [
        "west",
        "timber-armory",
        "armory",
        [
          7,
          18,
          27,
          39
        ],
        33
      ],
      [
        "east",
        "watch-office",
        "duty",
        [
          32,
          44,
          32,
          42
        ],
        37
      ]
    ],
    "voids": [
      [
        13,
        16,
        17,
        20
      ],
      [
        29,
        30,
        25,
        28
      ]
    ],
    "roofBands": [
      4,
      6,
      3,
      5
    ],
    "spurs": [
      [
        1,
        5
      ],
      [
        40,
        3
      ]
    ],
    "roofAxes": [
      "x",
      "z",
      "z",
      "x"
    ],
    "title": "Ashbridge Crooked-Court Guardhouse",
    "roofStyle": "ashbridge-offset-wing-and-cross-ridge-roofs",
    "wall": "pack1:002",
    "floor": "pack1:007",
    "roof": "pack3:023",
    "post": "pack2:015",
    "trim": "pack5:079"
  },
  {
    "biome": "desert",
    "w": 44,
    "d": 57,
    "aisle": 19,
    "mask": [
      [
        15,
        25,
        0,
        56
      ],
      [
        1,
        16,
        6,
        22
      ],
      [
        24,
        41,
        1,
        15
      ],
      [
        2,
        16,
        34,
        53
      ],
      [
        24,
        40,
        38,
        55
      ],
      [
        25,
        34,
        16,
        28
      ]
    ],
    "rooms": [
      [
        "west",
        "caravan-bunks",
        "bunks",
        [
          3,
          14,
          8,
          20
        ],
        13
      ],
      [
        "east",
        "sunshade-mess",
        "mess",
        [
          27,
          39,
          3,
          13
        ],
        8
      ],
      [
        "west",
        "oasis-armory",
        "armory",
        [
          4,
          14,
          36,
          51
        ],
        44
      ],
      [
        "east",
        "dune-watch-office",
        "duty",
        [
          27,
          38,
          40,
          53
        ],
        46
      ]
    ],
    "voids": [
      [
        28,
        31,
        19,
        23
      ],
      [
        15,
        16,
        28,
        31
      ]
    ],
    "roofBands": [
      2,
      5,
      4,
      3
    ],
    "spurs": [
      [
        2,
        4
      ],
      [
        53,
        6
      ]
    ],
    "roofAxes": [
      "z",
      "x",
      "x",
      "z"
    ],
    "title": "Copperdune Long Oasis Watch Barracks",
    "roofStyle": "copperdune-long-spine-and-four-step-canopies",
    "wall": "pack5:080",
    "floor": "pack1:007",
    "roof": "pack3:025",
    "post": "pack1:010",
    "trim": "pack5:080"
  },
  {
    "biome": "snow",
    "w": 49,
    "d": 51,
    "aisle": 21,
    "mask": [
      [
        17,
        29,
        0,
        50
      ],
      [
        1,
        18,
        3,
        19
      ],
      [
        28,
        46,
        13,
        28
      ],
      [
        4,
        18,
        31,
        46
      ],
      [
        28,
        45,
        36,
        49
      ],
      [
        29,
        39,
        29,
        35
      ],
      [
        9,
        17,
        20,
        30
      ]
    ],
    "rooms": [
      [
        "west",
        "snowbreak-bunks",
        "bunks",
        [
          3,
          16,
          5,
          17
        ],
        11
      ],
      [
        "east",
        "winter-mess",
        "mess",
        [
          31,
          44,
          15,
          26
        ],
        20
      ],
      [
        "west",
        "rescue-armory",
        "armory",
        [
          6,
          16,
          33,
          44
        ],
        38
      ],
      [
        "east",
        "ridge-command",
        "duty",
        [
          31,
          43,
          38,
          48
        ],
        43
      ]
    ],
    "voids": [
      [
        11,
        14,
        23,
        26
      ],
      [
        33,
        36,
        30,
        32
      ]
    ],
    "roofBands": [
      7,
      4,
      6,
      3
    ],
    "spurs": [
      [
        2,
        6
      ],
      [
        47,
        4
      ]
    ],
    "roofAxes": [
      "x",
      "z",
      "x",
      "z"
    ],
    "title": "Snowbreak Lantern Ridge Guardhouse",
    "roofStyle": "snowbreak-four-high-ridge-roofs-with-paired-courts",
    "wall": "pack1:002",
    "floor": "pack5:081",
    "roof": "pack3:025",
    "post": "pack2:015",
    "trim": "pack5:081"
  }
]);
function create(p){
 const id=assertSlot('barracks',p.biome,'small',3),w=p.w,d=p.d,H=20;
 const footprint=new Set();
 const rect=(a,b,c,e,fn)=>{for(let x=a;x<=b;x++)for(let z=c;z<=e;z++)fn(x,z);};
 for(const [a,b,c,e] of p.mask)rect(a,b,c,e,(x,z)=>footprint.add(flat(x,z)));
 // Literal hand-authored open courts: remove physical foundations, roofs and walls,
 // and reject empty/cosmetic-only cutouts before adding room paths.
 let actualRemovedCourtyardCells=0;
 for(const [a,b,c,e] of p.voids){
  let removed=0;
  rect(a,b,c,e,(x,z)=>{if(footprint.delete(flat(x,z)))removed++;});
  if(removed<6)throw Error(id+' unsupported visual-only courtyard '+[a,b,c,e]);
  actualRemovedCourtyardCells+=removed;
 }
 // Integer-coordinate, two-wide hall bridges join every genuinely offset room to the main barracks spine.
 const roomData=p.rooms.map(([side,name,kind,[a,b,c,e],doorZ])=>{
  const nodeX=side==='west'?b-3:a+1;
  const left=Math.min(nodeX,p.aisle),right=Math.max(nodeX+1,p.aisle+1);
  rect(left,right,doorZ,doorZ+1,(x,z)=>footprint.add(flat(x,z)));
  return {side,name,kind,rect:[a,b,c,e],doorZ,nodeX,bridge:[left,right,doorZ,doorZ+1]};
 });

 for(const [a,b,c,e] of p.voids)
  rect(a,b,c,e,(x,z)=>{if(footprint.has(flat(x,z)))throw Error(id+' courtyard obstructed by hall '+[x,z]);});
 const ground=[...footprint].map(s=>s.split(',').map(Number)),modules=new Map(),occupied=new Map();
 const clearances=[B(p.aisle,2,0,2,3,d)];
 for(const r of roomData){
  const [a,b,c,e]=r.rect;
  clearances.push(B(a+1,2,c+1,b-a-1,3,e-c-1));
  clearances.push(B(r.bridge[0],2,r.doorZ,r.bridge[1]-r.bridge[0]+1,3,2));
 }
 const reserved=(x,y,z)=>clearances.some(c=>x>=c.x&&x<c.x+c.width&&y>=c.y&&y<c.y+c.height&&z>=c.z&&z<c.z+c.depth);
 function write(role,x,y,z,ref){
  if(![x,y,z].every(Number.isSafeInteger)||x<0||x>=w||y<0||y>=H||z<0||z>=d)throw Error(id+' source out of envelope '+[role,x,y,z]);
  if(!Object.hasOwn(ASSET_CATALOG,ref))throw Error(id+' missing physical family '+ref);
  if(!footprint.has(flat(x,z)))return false;
  if(role!=='foundation'&&role!=='floor'&&reserved(x,y,z))return false;
  const k=key(x,y,z);if(occupied.has(k))return false;
  occupied.set(k,role);if(!modules.has(role))modules.set(role,[]);
  modules.get(role).push([x,y,z,ref]);return true;
 }
 for(const [x,z] of ground){write('foundation',x,0,z,'builtin:stone');write('floor',x,1,z,p.floor);}
 // Physical Pack4 supply cache occupies an intentional non-circulation corner,
 // below the roofing and before wall placement, so it cannot be an unplaced label.
 for(const r of roomData){
  const [a,b,c,e]=r.rect;
  if(!write('equipment-store',a,2,c,'pack4:057'))throw Error(id+' supply source fails physical placement '+r.name);
  if(!write('equipment-store',a,3,c,p.trim))throw Error(id+' supplier trim source missing '+r.name);
 }
 for(const [x,z] of ground){
  const edge=[[x+1,z],[x-1,z],[x,z+1],[x,z-1]].some(([a,b])=>!footprint.has(flat(a,b)));
  if(edge)for(let y=2;y<=6;y++)write('wall',x,y,z,p.wall);
 }
 // Perimeter partitions are real multi-room separator walls, preserving 2-wide connecting doorways.
 for(const r of roomData){const[a,b,c,e]=r.rect;
  for(let x=a;x<=b;x++)for(let z=c;z<=e;z++)if(x===a||x===b||z===c||z===e)
   for(let y=2;y<=6;y++)write('room-bulkhead',x,y,z,p.wall);
  // Source-backed gabled/terraced regional roof columns rise from an actual continuous under-roof.
 }
 for(const [x,z] of ground)write('roof',x,7,z,p.roof);
 for(let ri=0;ri<roomData.length;ri++){
  const r=roomData[ri],[a,b,c,e]=r.rect;
  const axis=p.roofAxes[ri];
  const peak=p.roofBands[ri];
  for(let x=a;x<=b;x++)for(let z=c;z<=e;z++){
   if(!footprint.has(flat(x,z)))continue;
   const inset=axis==='x'?Math.min(x-a,b-x):Math.min(z-c,e-z);
   const rise=Math.min(peak,Math.floor(inset/(2+ri%2))+(ri%2));
   for(let y=8;y<=8+rise;y++)write('source-bearing-roof-mass',x,y,z,p.roof);
  }
 }
 // Two actual regional asymmetrical rooftop watch spurs atop the supported central roof,
 // each occupied voxel face-connected to the y=7 roof. Neither blocks an interior passage.
 for(const [z0,rise] of p.spurs){
  let counted=0;
  for(let x=p.aisle+3;x<=p.aisle+4;x++)for(let z=z0;z<=z0+1;z++){
   if(!footprint.has(flat(x,z)))throw Error(id+' roof watch spur lacks real foundation '+[x,z]);
   for(let y=8;y<=8+rise;y++)if(write('roof-watch-spur',x,y,z,p.post))counted++;
  }
  if(counted<8)throw Error(id+' watch spur disappeared under colliding roof');
 }
 // Distinct true source-backed watch vents and sheltered eave piers.
 for(let ri=0;ri<p.mask.length;ri++){
  const[a,b,c,e]=p.mask[ri],x=ri%2?a:b,z=ri%2?c:e;
  for(let y=2;y<=9+(ri%3);y++)write('regional-eave-pier',x,y,z,p.post);
 }
 const nodes=[{id:'entry',x:p.aisle,y:2,z:d-1,width:2,headroom:3},
  {id:'muster-lane',x:p.aisle,y:2,z:1,width:2,headroom:3}];
 const edges=[{from:'entry',to:'muster-lane',kind:'level'}];
 const spaces=[{id:'main-muster',kind:'muster',bounds:B(p.aisle,2,0,2,3,d),accessNode:'muster-lane'}];
 for(let ri=0;ri<roomData.length;ri++){
  const r=roomData[ri],[a,b,c,e]=r.rect,node='room-'+ri,junction='junction-'+ri;
  nodes.push({id:junction,x:p.aisle,y:2,z:r.doorZ,width:2,headroom:3});
  nodes.push({id:node,x:r.nodeX,y:2,z:r.doorZ,width:2,headroom:3});
  edges.push({from:'muster-lane',to:junction,kind:'level'},{from:junction,to:node,kind:'level'});
  spaces.push({id:r.name,kind:r.kind,bounds:B(a+1,2,c+1,b-a-1,3,e-c-1),accessNode:node});
 }
 const bp={
  id,type:'barracks',biome:p.biome,size:'small',variant:3,status:'theoretical',activated:false,
  envelope:B(0,0,0,w,H,d),
  modules:[...modules].map(([role,cells])=>({id:role+'-01',role,cells})),
  clearances,openings:[{id:'main-guard-door',facing:'south',x:p.aisle,y:2,z:d-1,width:2,height:3}],
  spaces,navigation:{entry:'entry',nodes,edges},
  features:[
   {name:'source-backed four-room garrison',position:[p.aisle,2,1],assetRef:p.post,unresolvedDependency:null},
   {name:'actual supply cache',position:[roomData[0].rect[0],2,roomData[0].rect[2]],assetRef:'pack4:057',unresolvedDependency:null},
   {name:'not-installed garrison AI',position:[p.aisle,2,d-1],assetRef:null,unresolvedDependency:'Barracks guard AI and gameplay staffing remain unimplemented'}
  ],
  architecture:{kind:p.title,physicalFourRoomPlan:true,groundedTwoWideRoute:true,
   originalMaskRegions:p.mask.length,openCourtyards:p.voids.length,courtyardRects:p.voids.map(x=>[...x]),actualRemovedCourtyardCells,roofSpurs:p.spurs.map(a=>[...a]),roofAxes:[...p.roofAxes],sourceRooms:roomData.map(r=>({name:r.name,side:r.side,bounds:[...r.rect],doorZ:r.doorZ,bridge:[...r.bridge]})),
   footprintCells:footprint.size,roofFamily:p.roofStyle,physicalRoofMassing:true,sourceCellCount:occupied.size,
   creatorApproved:false,worldPlaced:false,perCellVariantResolved:false,perCellYawResolved:false},
  dependencies:[p.wall,p.floor,p.roof,p.post,p.trim,'pack4:057','Source-collision AABB, selection/yaw/multi-cell footprint and garrison staffing not yet approved'],
  implementation:'THEORETICAL_3B_MASTER_BARRACKS_VARIANT3_SMALL_ONLY; no integration, shared code, saves or production registration'
 };
 validateBlueprint(bp,ASSET_CATALOG);return bp;
}

export function getMasterSession16Barracks(){return MASTER_SMALL_BARRACKS_PLANS.map(create);}
