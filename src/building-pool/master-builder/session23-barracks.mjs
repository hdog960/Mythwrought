// Master session23 original large variant1 plans, protected Boughgate compiler ed174b7b0130905bba04a9080e92229b1c30c0d4 adapted only for isolated imports and corrected metadata.
// No world registration, gameplay, save migration, or changes outside this isolated builder lane.
import {assertSlot} from '../roadmap-3b/roster.mjs';
import {ASSET_CATALOG} from '../roadmap-3b/assets.mjs';
import {validateBlueprint} from '../roadmap-3b/contract.mjs';
const B=(x,y,z,width,height,depth)=>({x,y,z,width,height,depth});
const key=(x,y,z)=>x+','+y+','+z,flat=(x,z)=>x+','+z;
export const MASTER_LARGE_BARRACKS_PLANS=[
  {
    "biome": "desert",
    "w": 120,
    "d": 112,
    "aisle": 55,
    "mask": [
      [
        48,
        68,
        0,
        111
      ],
      [
        3,
        51,
        3,
        23
      ],
      [
        67,
        116,
        13,
        34
      ],
      [
        8,
        51,
        40,
        59
      ],
      [
        67,
        108,
        45,
        65
      ],
      [
        1,
        51,
        84,
        108
      ],
      [
        67,
        118,
        88,
        111
      ],
      [
        19,
        50,
        24,
        39
      ],
      [
        70,
        94,
        35,
        44
      ],
      [
        15,
        51,
        60,
        83
      ],
      [
        70,
        98,
        66,
        87
      ]
    ],
    "rooms": [
      [
        "west",
        "sungate-bunks",
        "bunks",
        [
          5,
          46,
          5,
          21
        ],
        12
      ],
      [
        "east",
        "oasis-mess",
        "mess",
        [
          71,
          114,
          15,
          32
        ],
        23
      ],
      [
        "west",
        "dune-armory",
        "armory",
        [
          10,
          46,
          42,
          57
        ],
        50
      ],
      [
        "east",
        "caravan-command",
        "duty",
        [
          71,
          106,
          47,
          63
        ],
        55
      ],
      [
        "west",
        "shade-infirmary",
        "infirmary",
        [
          3,
          46,
          86,
          106
        ],
        95
      ],
      [
        "east",
        "spear-drill-hall",
        "drill",
        [
          71,
          116,
          90,
          109
        ],
        100
      ],
      [
        "west",
        "sandchart-planning",
        "planning",
        [
          22,
          46,
          27,
          37
        ],
        32
      ],
      [
        "east",
        "sunmirror-signal",
        "signal",
        [
          74,
          91,
          36,
          43
        ],
        39
      ]
    ],
    "voids": [
      [
        17,
        23,
        64,
        74
      ],
      [
        76,
        84,
        70,
        79
      ],
      [
        49,
        52,
        68,
        75
      ],
      [
        65,
        68,
        77,
        82
      ],
      [
        15,
        18,
        76,
        82
      ],
      [
        93,
        98,
        66,
        70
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
        108,
        6
      ]
    ],
    "roofAxes": [
      "x",
      "z",
      "x",
      "z",
      "z",
      "x",
      "z",
      "x"
    ],
    "title": "Sungate Eight-Wing Caravan Fortress",
    "roofStyle": "sungate-offset-eight-sandstone-roofs-and-six-shade-courts",
    "wall": "pack5:080",
    "floor": "pack1:007",
    "roof": "pack3:025",
    "post": "pack1:010",
    "trim": "pack5:080"
  },
  {
    "biome": "snow",
    "w": 95,
    "d": 132,
    "aisle": 43,
    "mask": [
      [
        36,
        56,
        0,
        131
      ],
      [
        2,
        39,
        7,
        32
      ],
      [
        55,
        92,
        0,
        23
      ],
      [
        7,
        39,
        46,
        68
      ],
      [
        55,
        88,
        41,
        72
      ],
      [
        1,
        39,
        101,
        129
      ],
      [
        55,
        93,
        105,
        131
      ],
      [
        13,
        36,
        33,
        45
      ],
      [
        59,
        77,
        24,
        40
      ],
      [
        11,
        39,
        69,
        100
      ],
      [
        58,
        81,
        73,
        104
      ]
    ],
    "rooms": [
      [
        "west",
        "whitekeep-bunks",
        "bunks",
        [
          4,
          34,
          9,
          30
        ],
        19
      ],
      [
        "east",
        "hearth-mess",
        "mess",
        [
          59,
          90,
          2,
          21
        ],
        11
      ],
      [
        "west",
        "winter-armory",
        "armory",
        [
          9,
          34,
          48,
          66
        ],
        56
      ],
      [
        "east",
        "storm-command",
        "duty",
        [
          59,
          86,
          43,
          70
        ],
        55
      ],
      [
        "west",
        "rescue-infirmary",
        "infirmary",
        [
          3,
          34,
          103,
          127
        ],
        114
      ],
      [
        "east",
        "ice-drill-hall",
        "drill",
        [
          59,
          91,
          107,
          129
        ],
        119
      ],
      [
        "west",
        "avalanche-planning",
        "planning",
        [
          16,
          34,
          35,
          44
        ],
        39
      ],
      [
        "east",
        "beacon-signal",
        "signal",
        [
          62,
          75,
          27,
          38
        ],
        32
      ]
    ],
    "voids": [
      [
        15,
        23,
        75,
        85
      ],
      [
        64,
        72,
        82,
        92
      ],
      [
        37,
        40,
        76,
        84
      ],
      [
        53,
        56,
        93,
        100
      ],
      [
        11,
        15,
        94,
        99
      ],
      [
        78,
        81,
        80,
        86
      ]
    ],
    "roofBands": [
      8,
      5,
      7,
      6,
      4,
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
        128,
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
    "title": "Whitekeep Eight-Wing Winter Citadel",
    "roofStyle": "whitekeep-long-eight-steep-snow-ridges-and-six-rescue-courts",
    "wall": "pack1:002",
    "floor": "pack5:081",
    "roof": "pack3:025",
    "post": "pack2:015",
    "trim": "pack5:081"
  },
  {
    "biome": "mountain",
    "w": 135,
    "d": 98,
    "aisle": 62,
    "mask": [
      [
        53,
        77,
        0,
        97
      ],
      [
        2,
        56,
        1,
        19
      ],
      [
        76,
        132,
        14,
        33
      ],
      [
        11,
        56,
        35,
        51
      ],
      [
        76,
        125,
        43,
        61
      ],
      [
        1,
        56,
        75,
        97
      ],
      [
        76,
        133,
        79,
        97
      ],
      [
        25,
        53,
        20,
        34
      ],
      [
        80,
        101,
        34,
        42
      ],
      [
        20,
        56,
        52,
        74
      ],
      [
        80,
        104,
        62,
        78
      ]
    ],
    "rooms": [
      [
        "west",
        "ironcrest-bunks",
        "bunks",
        [
          4,
          50,
          3,
          17
        ],
        9
      ],
      [
        "east",
        "ridge-mess",
        "mess",
        [
          80,
          130,
          16,
          31
        ],
        23
      ],
      [
        "west",
        "basalt-armory",
        "armory",
        [
          13,
          50,
          37,
          49
        ],
        43
      ],
      [
        "east",
        "summit-command",
        "duty",
        [
          80,
          123,
          45,
          59
        ],
        52
      ],
      [
        "west",
        "cliff-rescue-ward",
        "infirmary",
        [
          3,
          50,
          77,
          95
        ],
        85
      ],
      [
        "east",
        "rope-drill-gallery",
        "drill",
        [
          80,
          131,
          81,
          95
        ],
        89
      ],
      [
        "west",
        "ridge-planning",
        "planning",
        [
          29,
          50,
          23,
          32
        ],
        27
      ],
      [
        "east",
        "peak-signal",
        "signal",
        [
          83,
          99,
          35,
          41
        ],
        38
      ]
    ],
    "voids": [
      [
        27,
        36,
        57,
        66
      ],
      [
        85,
        94,
        66,
        73
      ],
      [
        54,
        57,
        59,
        66
      ],
      [
        74,
        77,
        70,
        75
      ],
      [
        20,
        24,
        67,
        73
      ],
      [
        94,
        100,
        62,
        65
      ]
    ],
    "roofBands": [
      5,
      8,
      7,
      4,
      8,
      6,
      3,
      5
    ],
    "spurs": [
      [
        1,
        8
      ],
      [
        94,
        7
      ]
    ],
    "roofAxes": [
      "x",
      "z",
      "x",
      "z",
      "z",
      "x",
      "z",
      "x"
    ],
    "title": "Ironcrest Eight-Wing Summit Stronghold",
    "roofStyle": "ironcrest-broad-cross-ridge-crowns-and-six-highland-courts",
    "wall": "pack1:002",
    "floor": "pack1:007",
    "roof": "pack3:025",
    "post": "pack1:010",
    "trim": "pack5:079"
  }
];
const plans=MASTER_LARGE_BARRACKS_PLANS;
function create(p){
 const id=assertSlot('barracks',p.biome,'large',1),w=p.w,d=p.d,H=24;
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
  id,type:'barracks',biome:p.biome,size:'large',variant:1,status:'theoretical',activated:false,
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
  implementation:'THEORETICAL_3B_MASTER_LARGE_VARIANT1_ONLY; no integration, shared code, saves or production registration'
 };
 validateBlueprint(bp,ASSET_CATALOG);return bp;
}
export function getMasterSession23Barracks(){return plans.map(create);}
