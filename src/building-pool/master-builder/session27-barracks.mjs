// Master session27 original large variant3/4 plans, protected Boughgate physical compiler retained.
// No world registration, gameplay, save migration, or changes outside this isolated builder lane.
import {assertSlot} from '../roadmap-3b/roster.mjs';
import {ASSET_CATALOG} from '../roadmap-3b/assets.mjs';
import {validateBlueprint} from '../roadmap-3b/contract.mjs';
const B=(x,y,z,width,height,depth)=>({x,y,z,width,height,depth});
const key=(x,y,z)=>x+','+y+','+z,flat=(x,z)=>x+','+z;
export const MASTER_LARGE_BARRACKS_PLANS=[
  {
    "biome": "enchanted-forest",
    "variant": 3,
    "w": 116,
    "d": 176,
    "aisle": 53,
    "mask": [
      [
        44,
        68,
        0,
        175
      ],
      [
        2,
        47,
        11,
        42
      ],
      [
        67,
        113,
        0,
        26
      ],
      [
        9,
        47,
        57,
        82
      ],
      [
        67,
        107,
        47,
        85
      ],
      [
        1,
        47,
        137,
        173
      ],
      [
        67,
        114,
        143,
        175
      ],
      [
        17,
        44,
        43,
        56
      ],
      [
        71,
        92,
        27,
        46
      ],
      [
        15,
        47,
        83,
        136
      ],
      [
        71,
        97,
        86,
        142
      ]
    ],
    "rooms": [
      [
        "west",
        "moonspire-bunks",
        "bunks",
        [
          4,
          41,
          13,
          40
        ],
        26
      ],
      [
        "east",
        "starhearth-mess",
        "mess",
        [
          71,
          111,
          2,
          24
        ],
        13
      ],
      [
        "west",
        "thornward-armory",
        "armory",
        [
          11,
          41,
          59,
          80
        ],
        69
      ],
      [
        "east",
        "canopy-command",
        "duty",
        [
          71,
          105,
          49,
          83
        ],
        65
      ],
      [
        "west",
        "moss-rescue-ward",
        "infirmary",
        [
          3,
          41,
          139,
          171
        ],
        154
      ],
      [
        "east",
        "lantern-drill-gallery",
        "drill",
        [
          71,
          112,
          145,
          173
        ],
        159
      ],
      [
        "west",
        "rootchart-planning",
        "planning",
        [
          20,
          41,
          46,
          54
        ],
        50
      ],
      [
        "east",
        "moonbeacon-signal",
        "signal",
        [
          74,
          90,
          30,
          44
        ],
        36
      ]
    ],
    "voids": [
      [
        21,
        33,
        91,
        106
      ],
      [
        78,
        88,
        95,
        110
      ],
      [
        45,
        48,
        102,
        115
      ],
      [
        65,
        68,
        118,
        129
      ],
      [
        16,
        24,
        122,
        133
      ],
      [
        89,
        96,
        130,
        140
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
        172,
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
    "title": "Moonspire Eight-Wing Verdant Bastion",
    "roofStyle": "moonspire-long-canopy-roofs-six-open-starlight-courts",
    "wall": "pack2:015",
    "floor": "pack2:013",
    "roof": "pack3:023",
    "post": "pack2:022",
    "trim": "pack5:079"
  },
  {
    "biome": "mountain",
    "variant": 3,
    "w": 171,
    "d": 123,
    "aisle": 81,
    "mask": [
      [
        72,
        97,
        0,
        122
      ],
      [
        1,
        75,
        2,
        22
      ],
      [
        96,
        168,
        17,
        39
      ],
      [
        17,
        75,
        43,
        63
      ],
      [
        96,
        150,
        50,
        72
      ],
      [
        3,
        75,
        93,
        120
      ],
      [
        96,
        169,
        99,
        122
      ],
      [
        29,
        72,
        23,
        42
      ],
      [
        100,
        126,
        40,
        49
      ],
      [
        24,
        75,
        64,
        92
      ],
      [
        100,
        133,
        73,
        98
      ]
    ],
    "rooms": [
      [
        "west",
        "highspire-bunks",
        "bunks",
        [
          3,
          69,
          4,
          20
        ],
        12
      ],
      [
        "east",
        "ridgehearth-mess",
        "mess",
        [
          100,
          166,
          19,
          37
        ],
        28
      ],
      [
        "west",
        "granite-armory",
        "armory",
        [
          19,
          69,
          45,
          61
        ],
        52
      ],
      [
        "east",
        "summit-command",
        "duty",
        [
          100,
          148,
          52,
          70
        ],
        61
      ],
      [
        "west",
        "cliff-rescue-ward",
        "infirmary",
        [
          5,
          69,
          95,
          118
        ],
        106
      ],
      [
        "east",
        "rope-drill-gallery",
        "drill",
        [
          100,
          167,
          101,
          120
        ],
        110
      ],
      [
        "west",
        "ridgechart-planning",
        "planning",
        [
          32,
          69,
          26,
          40
        ],
        33
      ],
      [
        "east",
        "peak-signal",
        "signal",
        [
          103,
          124,
          42,
          48
        ],
        45
      ]
    ],
    "voids": [
      [
        31,
        45,
        69,
        79
      ],
      [
        106,
        118,
        78,
        88
      ],
      [
        73,
        76,
        71,
        82
      ],
      [
        94,
        97,
        87,
        94
      ],
      [
        25,
        34,
        84,
        90
      ],
      [
        124,
        132,
        92,
        97
      ]
    ],
    "roofBands": [
      7,
      8,
      5,
      6,
      8,
      4,
      5,
      3
    ],
    "spurs": [
      [
        1,
        8
      ],
      [
        119,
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
    "title": "Highspire Eight-Wing Ridgeward Fortress",
    "roofStyle": "highspire-wide-staggered-ridge-roofs-six-rescue-courts",
    "wall": "pack1:002",
    "floor": "pack1:007",
    "roof": "pack3:025",
    "post": "pack1:010",
    "trim": "pack5:079"
  },
  {
    "biome": "temperate",
    "variant": 4,
    "w": 151,
    "d": 151,
    "aisle": 70,
    "mask": [
      [
        60,
        86,
        0,
        150
      ],
      [
        2,
        63,
        6,
        35
      ],
      [
        85,
        148,
        0,
        23
      ],
      [
        13,
        63,
        53,
        78
      ],
      [
        85,
        139,
        46,
        75
      ],
      [
        1,
        63,
        117,
        148
      ],
      [
        85,
        149,
        126,
        150
      ],
      [
        24,
        60,
        36,
        52
      ],
      [
        89,
        116,
        24,
        45
      ],
      [
        21,
        63,
        79,
        116
      ],
      [
        89,
        124,
        76,
        125
      ]
    ],
    "rooms": [
      [
        "west",
        "rivercrown-bunks",
        "bunks",
        [
          4,
          57,
          8,
          33
        ],
        20
      ],
      [
        "east",
        "oakhearth-mess",
        "mess",
        [
          89,
          146,
          2,
          21
        ],
        11
      ],
      [
        "west",
        "ironwood-armory",
        "armory",
        [
          15,
          57,
          55,
          76
        ],
        65
      ],
      [
        "east",
        "river-command",
        "duty",
        [
          89,
          137,
          48,
          73
        ],
        60
      ],
      [
        "west",
        "field-rescue-ward",
        "infirmary",
        [
          3,
          57,
          119,
          146
        ],
        132
      ],
      [
        "east",
        "archery-drill-gallery",
        "drill",
        [
          89,
          147,
          128,
          148
        ],
        138
      ],
      [
        "west",
        "bridgechart-planning",
        "planning",
        [
          27,
          57,
          39,
          50
        ],
        44
      ],
      [
        "east",
        "riverbeacon-signal",
        "signal",
        [
          92,
          114,
          27,
          43
        ],
        35
      ]
    ],
    "voids": [
      [
        28,
        42,
        85,
        98
      ],
      [
        96,
        109,
        84,
        97
      ],
      [
        61,
        64,
        91,
        103
      ],
      [
        83,
        86,
        108,
        116
      ],
      [
        22,
        32,
        105,
        113
      ],
      [
        115,
        123,
        115,
        123
      ]
    ],
    "roofBands": [
      8,
      6,
      4,
      7,
      5,
      8,
      3,
      5
    ],
    "spurs": [
      [
        1,
        7
      ],
      [
        147,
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
      "x",
      "z"
    ],
    "title": "Rivercrown Eight-Wing Greenwood Citadel",
    "roofStyle": "rivercrown-square-crossriver-roofs-six-open-light-courts",
    "wall": "pack1:002",
    "floor": "pack1:007",
    "roof": "pack3:023",
    "post": "pack2:015",
    "trim": "pack5:079"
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
  implementation:'THEORETICAL_3B_MASTER_LARGE_VARIANT3_AND_4_ONLY; no integration, shared code, saves or production registration'
 };
 validateBlueprint(bp,ASSET_CATALOG);return bp;
}
export function getMasterSession27Barracks(){return plans.map(create);}
