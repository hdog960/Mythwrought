// Master session26 original large variant3 plans, protected Boughgate physical compiler retained.
// No world registration, gameplay, save migration, or changes outside this isolated builder lane.
import {assertSlot} from '../roadmap-3b/roster.mjs';
import {ASSET_CATALOG} from '../roadmap-3b/assets.mjs';
import {validateBlueprint} from '../roadmap-3b/contract.mjs';
const B=(x,y,z,width,height,depth)=>({x,y,z,width,height,depth});
const key=(x,y,z)=>x+','+y+','+z,flat=(x,z)=>x+','+z;
export const MASTER_LARGE_BARRACKS_PLANS=[
  {
    "biome": "temperate",
    "variant": 3,
    "w": 163,
    "d": 111,
    "aisle": 76,
    "mask": [
      [
        67,
        91,
        0,
        110
      ],
      [
        3,
        70,
        7,
        29
      ],
      [
        90,
        158,
        0,
        17
      ],
      [
        18,
        70,
        47,
        64
      ],
      [
        90,
        141,
        38,
        59
      ],
      [
        1,
        70,
        82,
        108
      ],
      [
        90,
        161,
        91,
        110
      ],
      [
        30,
        67,
        30,
        46
      ],
      [
        94,
        116,
        18,
        37
      ],
      [
        24,
        70,
        65,
        81
      ],
      [
        94,
        126,
        60,
        90
      ]
    ],
    "rooms": [
      [
        "west",
        "oakwatch-bunks",
        "bunks",
        [
          5,
          64,
          9,
          27
        ],
        17
      ],
      [
        "east",
        "brookhearth-mess",
        "mess",
        [
          94,
          156,
          2,
          15
        ],
        8
      ],
      [
        "west",
        "ironleaf-armory",
        "armory",
        [
          20,
          64,
          49,
          62
        ],
        55
      ],
      [
        "east",
        "river-command",
        "duty",
        [
          94,
          139,
          40,
          57
        ],
        48
      ],
      [
        "west",
        "field-rescue-ward",
        "infirmary",
        [
          3,
          64,
          84,
          106
        ],
        95
      ],
      [
        "east",
        "archery-drill-gallery",
        "drill",
        [
          94,
          159,
          93,
          108
        ],
        100
      ],
      [
        "west",
        "bridgechart-planning",
        "planning",
        [
          33,
          64,
          33,
          44
        ],
        38
      ],
      [
        "east",
        "riverbeacon-signal",
        "signal",
        [
          97,
          114,
          21,
          35
        ],
        28
      ]
    ],
    "voids": [
      [
        29,
        42,
        68,
        76
      ],
      [
        100,
        112,
        67,
        80
      ],
      [
        68,
        71,
        69,
        77
      ],
      [
        88,
        91,
        73,
        83
      ],
      [
        44,
        53,
        72,
        80
      ],
      [
        118,
        125,
        82,
        88
      ]
    ],
    "roofBands": [
      8,
      4,
      6,
      8,
      5,
      7,
      4,
      6
    ],
    "spurs": [
      [
        1,
        8
      ],
      [
        107,
        7
      ]
    ],
    "roofAxes": [
      "x",
      "z",
      "z",
      "x",
      "z",
      "x",
      "x",
      "z"
    ],
    "title": "Oakwatch Eight-Wing Riverward Fortress",
    "roofStyle": "oakwatch-wide-staggered-crossriver-gables-and-six-open-courts",
    "wall": "pack1:002",
    "floor": "pack1:007",
    "roof": "pack3:023",
    "post": "pack2:015",
    "trim": "pack5:079"
  },
  {
    "biome": "desert",
    "variant": 3,
    "w": 110,
    "d": 167,
    "aisle": 50,
    "mask": [
      [
        42,
        64,
        0,
        166
      ],
      [
        2,
        45,
        1,
        28
      ],
      [
        63,
        107,
        14,
        40
      ],
      [
        9,
        45,
        51,
        76
      ],
      [
        63,
        100,
        60,
        92
      ],
      [
        1,
        45,
        128,
        164
      ],
      [
        63,
        108,
        139,
        166
      ],
      [
        17,
        42,
        29,
        50
      ],
      [
        67,
        85,
        41,
        59
      ],
      [
        15,
        45,
        77,
        127
      ],
      [
        67,
        91,
        93,
        138
      ]
    ],
    "rooms": [
      [
        "west",
        "glasswatch-bunks",
        "bunks",
        [
          4,
          39,
          3,
          26
        ],
        14
      ],
      [
        "east",
        "saffron-mess",
        "mess",
        [
          67,
          105,
          16,
          38
        ],
        27
      ],
      [
        "west",
        "sunforge-armory",
        "armory",
        [
          11,
          39,
          53,
          74
        ],
        63
      ],
      [
        "east",
        "caravan-command",
        "duty",
        [
          67,
          98,
          62,
          90
        ],
        75
      ],
      [
        "west",
        "oasis-rescue-ward",
        "infirmary",
        [
          3,
          39,
          130,
          162
        ],
        145
      ],
      [
        "east",
        "spear-drill-gallery",
        "drill",
        [
          67,
          106,
          141,
          164
        ],
        152
      ],
      [
        "west",
        "dunechart-planning",
        "planning",
        [
          20,
          39,
          32,
          48
        ],
        40
      ],
      [
        "east",
        "sunmirror-signal",
        "signal",
        [
          70,
          83,
          44,
          57
        ],
        50
      ]
    ],
    "voids": [
      [
        20,
        30,
        87,
        101
      ],
      [
        73,
        82,
        101,
        115
      ],
      [
        43,
        46,
        96,
        109
      ],
      [
        61,
        64,
        117,
        128
      ],
      [
        16,
        23,
        115,
        124
      ],
      [
        84,
        90,
        125,
        135
      ]
    ],
    "roofBands": [
      7,
      6,
      8,
      5,
      8,
      4,
      5,
      3
    ],
    "spurs": [
      [
        1,
        7
      ],
      [
        163,
        8
      ]
    ],
    "roofAxes": [
      "z",
      "x",
      "z",
      "x",
      "x",
      "z",
      "z",
      "x"
    ],
    "title": "Glasswatch Eight-Wing Dune Citadel",
    "roofStyle": "glasswatch-long-offset-sandstone-terraces-and-six-shade-courts",
    "wall": "pack5:080",
    "floor": "pack1:007",
    "roof": "pack3:025",
    "post": "pack1:010",
    "trim": "pack5:080"
  },
  {
    "biome": "snow",
    "variant": 3,
    "w": 144,
    "d": 138,
    "aisle": 67,
    "mask": [
      [
        59,
        82,
        0,
        137
      ],
      [
        1,
        62,
        9,
        33
      ],
      [
        81,
        140,
        1,
        24
      ],
      [
        10,
        62,
        49,
        73
      ],
      [
        81,
        132,
        44,
        72
      ],
      [
        3,
        62,
        108,
        135
      ],
      [
        81,
        142,
        114,
        137
      ],
      [
        23,
        59,
        34,
        48
      ],
      [
        85,
        109,
        25,
        43
      ],
      [
        20,
        62,
        74,
        107
      ],
      [
        85,
        115,
        73,
        113
      ]
    ],
    "rooms": [
      [
        "west",
        "rimegate-bunks",
        "bunks",
        [
          3,
          56,
          11,
          31
        ],
        20
      ],
      [
        "east",
        "winterhearth-mess",
        "mess",
        [
          85,
          138,
          3,
          22
        ],
        12
      ],
      [
        "west",
        "snowguard-armory",
        "armory",
        [
          12,
          56,
          51,
          71
        ],
        60
      ],
      [
        "east",
        "storm-command",
        "duty",
        [
          85,
          130,
          46,
          70
        ],
        57
      ],
      [
        "west",
        "avalanche-rescue-ward",
        "infirmary",
        [
          5,
          56,
          110,
          133
        ],
        121
      ],
      [
        "east",
        "ice-rope-drill",
        "drill",
        [
          85,
          140,
          116,
          135
        ],
        125
      ],
      [
        "west",
        "snowchart-planning",
        "planning",
        [
          26,
          56,
          37,
          46
        ],
        41
      ],
      [
        "east",
        "beacon-signal",
        "signal",
        [
          88,
          107,
          28,
          41
        ],
        34
      ]
    ],
    "voids": [
      [
        26,
        39,
        80,
        92
      ],
      [
        91,
        103,
        81,
        93
      ],
      [
        60,
        63,
        83,
        95
      ],
      [
        79,
        82,
        98,
        108
      ],
      [
        21,
        29,
        98,
        105
      ],
      [
        106,
        114,
        101,
        110
      ]
    ],
    "roofBands": [
      8,
      5,
      7,
      6,
      8,
      4,
      3,
      6
    ],
    "spurs": [
      [
        1,
        8
      ],
      [
        134,
        7
      ]
    ],
    "roofAxes": [
      "z",
      "x",
      "x",
      "z",
      "x",
      "z",
      "z",
      "x"
    ],
    "title": "Rimegate Eight-Wing Stormwall Keep",
    "roofStyle": "rimegate-square-staggered-snow-roofs-and-six-rescue-courts",
    "wall": "pack1:002",
    "floor": "pack5:081",
    "roof": "pack3:025",
    "post": "pack2:015",
    "trim": "pack5:081"
  }
];
const plans=MASTER_LARGE_BARRACKS_PLANS;
function create(p){
 const id=assertSlot('barracks',p.biome,'large',p.variant),w=p.w,d=p.d,H=24;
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
  id,type:'barracks',biome:p.biome,size:'large',variant:p.variant,status:'theoretical',activated:false,
  envelope:B(0,0,0,w,H,d),
  modules:[...modules].map(([role,cells])=>({id:role+'-01',role,cells})),
  clearances,openings:[{id:'main-guard-door',facing:'south',x:p.aisle,y:2,z:d-1,width:2,height:3}],
  spaces,navigation:{entry:'entry',nodes,edges},
  features:[
   {name:'source-backed eight-room large garrison',position:[p.aisle,2,1],assetRef:p.post,unresolvedDependency:null},
   {name:'actual supply cache',position:[roomData[0].rect[0],2,roomData[0].rect[2]],assetRef:'pack4:057',unresolvedDependency:null},
   {name:'not-installed garrison AI',position:[p.aisle,2,d-1],assetRef:null,unresolvedDependency:'Barracks guard AI and gameplay staffing remain unimplemented'}
  ],
  architecture:{kind:p.title,physicalEightRoomPlan:true,groundedTwoWideRoute:true,
   originalMaskRegions:p.mask.length,openCourtyards:p.voids.length,courtyardRects:p.voids.map(x=>[...x]),actualRemovedCourtyardCells,roofSpurs:p.spurs.map(a=>[...a]),roofAxes:[...p.roofAxes],sourceRooms:roomData.map(r=>({name:r.name,side:r.side,bounds:[...r.rect],doorZ:r.doorZ,bridge:[...r.bridge]})),
   footprintCells:footprint.size,roofFamily:p.roofStyle,physicalRoofMassing:true,sourceCellCount:occupied.size,
   creatorApproved:false,worldPlaced:false,perCellVariantResolved:false,perCellYawResolved:false},
  dependencies:[p.wall,p.floor,p.roof,p.post,p.trim,'pack4:057','Source-collision AABB, selection/yaw/multi-cell footprint and garrison staffing not yet approved'],
  implementation:'THEORETICAL_3B_MASTER_LARGE_VARIANT3_ONLY; no integration, shared code, saves or production registration'
 };
 validateBlueprint(bp,ASSET_CATALOG);return bp;
}
export function getMasterSession26Barracks(){return plans.map(create);}
