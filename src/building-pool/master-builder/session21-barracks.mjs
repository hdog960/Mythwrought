// Master session 21: mountain medium3 and temperate/desert medium4 original plans; protected coordinate compiler retained except per-plan slot identity.
import {assertSlot} from '../roadmap-3b/roster.mjs';
import {ASSET_CATALOG} from '../roadmap-3b/assets.mjs';
import {validateBlueprint} from '../roadmap-3b/contract.mjs';
const B=(x,y,z,width,height,depth)=>({x,y,z,width,height,depth});
const key=(x,y,z)=>x+','+y+','+z,flat=(x,z)=>x+','+z;

export const MASTER_MEDIUM_BARRACKS_PLANS=Object.freeze([
  {
    "biome": "mountain",
    "variant": 3,
    "w": 72,
    "d": 103,
    "aisle": 32,
    "mask": [
      [
        26,
        42,
        0,
        102
      ],
      [
        2,
        28,
        3,
        23
      ],
      [
        41,
        68,
        14,
        33
      ],
      [
        7,
        28,
        39,
        60
      ],
      [
        41,
        70,
        43,
        65
      ],
      [
        1,
        28,
        78,
        100
      ],
      [
        41,
        65,
        82,
        102
      ],
      [
        12,
        26,
        24,
        38
      ],
      [
        43,
        56,
        34,
        42
      ],
      [
        15,
        27,
        61,
        77
      ],
      [
        43,
        58,
        66,
        81
      ]
    ],
    "rooms": [
      [
        "west",
        "cragspire-bunks",
        "bunks",
        [
          4,
          24,
          5,
          21
        ],
        13
      ],
      [
        "east",
        "cliffhearth-mess",
        "mess",
        [
          44,
          66,
          16,
          31
        ],
        23
      ],
      [
        "west",
        "ridge-armory",
        "armory",
        [
          9,
          24,
          41,
          58
        ],
        48
      ],
      [
        "east",
        "summit-command",
        "duty",
        [
          44,
          68,
          45,
          63
        ],
        54
      ],
      [
        "west",
        "rescue-infirmary",
        "infirmary",
        [
          3,
          24,
          80,
          98
        ],
        88
      ],
      [
        "east",
        "rope-drill-gallery",
        "drill",
        [
          44,
          63,
          84,
          100
        ],
        92
      ]
    ],
    "voids": [
      [
        14,
        19,
        28,
        33
      ],
      [
        46,
        51,
        36,
        40
      ],
      [
        17,
        23,
        65,
        71
      ],
      [
        46,
        52,
        71,
        76
      ],
      [
        27,
        29,
        34,
        38
      ],
      [
        39,
        42,
        73,
        78
      ]
    ],
    "roofBands": [
      7,
      3,
      5,
      6,
      2,
      4
    ],
    "spurs": [
      [
        1,
        7
      ],
      [
        99,
        6
      ]
    ],
    "roofAxes": [
      "z",
      "x",
      "z",
      "x",
      "x",
      "z"
    ],
    "title": "Cragspire Six-Court Summit Garrison",
    "roofStyle": "cragspire-long-six-ridge-crowns-and-rescue-courts",
    "wall": "pack1:002",
    "floor": "pack1:007",
    "roof": "pack3:025",
    "post": "pack1:010",
    "trim": "pack5:079"
  },
  {
    "biome": "temperate",
    "variant": 4,
    "w": 99,
    "d": 77,
    "aisle": 46,
    "mask": [
      [
        41,
        55,
        0,
        76
      ],
      [
        1,
        43,
        1,
        15
      ],
      [
        54,
        96,
        19,
        33
      ],
      [
        10,
        43,
        27,
        43
      ],
      [
        54,
        89,
        40,
        55
      ],
      [
        3,
        43,
        61,
        76
      ],
      [
        54,
        97,
        63,
        76
      ],
      [
        20,
        41,
        16,
        26
      ],
      [
        58,
        76,
        34,
        39
      ],
      [
        19,
        41,
        44,
        60
      ],
      [
        61,
        80,
        56,
        62
      ]
    ],
    "rooms": [
      [
        "west",
        "alderstone-bunks",
        "bunks",
        [
          3,
          39,
          3,
          13
        ],
        8
      ],
      [
        "east",
        "river-mess",
        "mess",
        [
          57,
          94,
          21,
          31
        ],
        26
      ],
      [
        "west",
        "greenward-armory",
        "armory",
        [
          12,
          39,
          29,
          41
        ],
        35
      ],
      [
        "east",
        "bridge-command",
        "duty",
        [
          57,
          87,
          42,
          53
        ],
        47
      ],
      [
        "west",
        "healing-ward",
        "infirmary",
        [
          5,
          39,
          63,
          74
        ],
        68
      ],
      [
        "east",
        "long-drill-gallery",
        "drill",
        [
          57,
          95,
          65,
          74
        ],
        70
      ]
    ],
    "voids": [
      [
        23,
        30,
        18,
        23
      ],
      [
        62,
        69,
        35,
        38
      ],
      [
        24,
        31,
        48,
        54
      ],
      [
        65,
        72,
        57,
        61
      ],
      [
        42,
        44,
        18,
        23
      ],
      [
        52,
        55,
        57,
        61
      ]
    ],
    "roofBands": [
      4,
      6,
      7,
      2,
      5,
      3
    ],
    "spurs": [
      [
        1,
        5
      ],
      [
        73,
        7
      ]
    ],
    "roofAxes": [
      "x",
      "z",
      "x",
      "z",
      "z",
      "x"
    ],
    "title": "Alderstone Six-Court Crossriver Garrison",
    "roofStyle": "alderstone-wide-crossriver-gables-and-six-light-courts",
    "wall": "pack1:002",
    "floor": "pack1:007",
    "roof": "pack3:023",
    "post": "pack2:015",
    "trim": "pack5:079"
  },
  {
    "biome": "desert",
    "variant": 4,
    "w": 68,
    "d": 110,
    "aisle": 30,
    "mask": [
      [
        24,
        40,
        0,
        109
      ],
      [
        2,
        26,
        9,
        33
      ],
      [
        39,
        65,
        0,
        16
      ],
      [
        4,
        26,
        43,
        56
      ],
      [
        39,
        62,
        35,
        58
      ],
      [
        1,
        26,
        73,
        108
      ],
      [
        39,
        66,
        82,
        109
      ],
      [
        10,
        24,
        34,
        42
      ],
      [
        40,
        52,
        17,
        34
      ],
      [
        9,
        25,
        57,
        72
      ],
      [
        40,
        54,
        59,
        81
      ]
    ],
    "rooms": [
      [
        "west",
        "dunewatch-bunks",
        "bunks",
        [
          4,
          22,
          11,
          31
        ],
        19
      ],
      [
        "east",
        "saffron-mess",
        "mess",
        [
          43,
          63,
          2,
          14
        ],
        7
      ],
      [
        "west",
        "sunforge-armory",
        "armory",
        [
          6,
          22,
          45,
          54
        ],
        49
      ],
      [
        "east",
        "caravan-command",
        "duty",
        [
          43,
          60,
          37,
          56
        ],
        47
      ],
      [
        "west",
        "oasis-infirmary",
        "infirmary",
        [
          3,
          22,
          75,
          106
        ],
        91
      ],
      [
        "east",
        "spear-drill-hall",
        "drill",
        [
          43,
          64,
          84,
          107
        ],
        97
      ]
    ],
    "voids": [
      [
        12,
        17,
        36,
        40
      ],
      [
        44,
        49,
        22,
        29
      ],
      [
        12,
        18,
        61,
        67
      ],
      [
        45,
        51,
        66,
        73
      ],
      [
        25,
        27,
        62,
        68
      ],
      [
        37,
        40,
        75,
        79
      ]
    ],
    "roofBands": [
      6,
      2,
      5,
      7,
      3,
      4
    ],
    "spurs": [
      [
        1,
        5
      ],
      [
        106,
        6
      ]
    ],
    "roofAxes": [
      "z",
      "x",
      "x",
      "z",
      "x",
      "z"
    ],
    "title": "Dunewatch Six-Court Saffron Citadel",
    "roofStyle": "dunewatch-long-asymmetric-shade-terraces-and-six-courts",
    "wall": "pack5:080",
    "floor": "pack1:007",
    "roof": "pack3:025",
    "post": "pack1:010",
    "trim": "pack5:080"
  }
]);
function create(p){
 const id=assertSlot('barracks',p.biome,'medium',p.variant),w=p.w,d=p.d,H=20;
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
  id,type:'barracks',biome:p.biome,size:'medium',variant:p.variant,status:'theoretical',activated:false,
  envelope:B(0,0,0,w,H,d),
  modules:[...modules].map(([role,cells])=>({id:role+'-01',role,cells})),
  clearances,openings:[{id:'main-guard-door',facing:'south',x:p.aisle,y:2,z:d-1,width:2,height:3}],
  spaces,navigation:{entry:'entry',nodes,edges},
  features:[
   {name:'source-backed six-room medium garrison',position:[p.aisle,2,1],assetRef:p.post,unresolvedDependency:null},
   {name:'actual supply cache',position:[roomData[0].rect[0],2,roomData[0].rect[2]],assetRef:'pack4:057',unresolvedDependency:null},
   {name:'not-installed garrison AI',position:[p.aisle,2,d-1],assetRef:null,unresolvedDependency:'Barracks guard AI and gameplay staffing remain unimplemented'}
  ],
  architecture:{kind:p.title,physicalSixRoomPlan:true,groundedTwoWideRoute:true,
   originalMaskRegions:p.mask.length,openCourtyards:p.voids.length,courtyardRects:p.voids.map(x=>[...x]),actualRemovedCourtyardCells,roofSpurs:p.spurs.map(a=>[...a]),roofAxes:[...p.roofAxes],sourceRooms:roomData.map(r=>({name:r.name,side:r.side,bounds:[...r.rect],doorZ:r.doorZ,bridge:[...r.bridge]})),
   footprintCells:footprint.size,roofFamily:p.roofStyle,physicalRoofMassing:true,sourceCellCount:occupied.size,
   creatorApproved:false,worldPlaced:false,perCellVariantResolved:false,perCellYawResolved:false},
  dependencies:[p.wall,p.floor,p.roof,p.post,p.trim,'pack4:057','Source-collision AABB, selection/yaw/multi-cell footprint and garrison staffing not yet approved'],
  implementation:'THEORETICAL_3B_MASTER_BUILDER_MEDIUM_VARIANT3_AND_4_ONLY; no integration, shared code, saves or production registration'
 };
 validateBlueprint(bp,ASSET_CATALOG);return bp;
}

export function getMasterSession21Barracks(){return MASTER_MEDIUM_BARRACKS_PLANS.map(create);}
