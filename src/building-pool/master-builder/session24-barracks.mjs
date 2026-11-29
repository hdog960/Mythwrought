// Master session24 original large variant1/2 plans, protected Boughgate physical compiler retained; slot metadata generalized.
// No world registration, gameplay, save migration, or changes outside this isolated builder lane.
import {assertSlot} from '../roadmap-3b/roster.mjs';
import {ASSET_CATALOG} from '../roadmap-3b/assets.mjs';
import {validateBlueprint} from '../roadmap-3b/contract.mjs';
const B=(x,y,z,width,height,depth)=>({x,y,z,width,height,depth});
const key=(x,y,z)=>x+','+y+','+z,flat=(x,z)=>x+','+z;
export const MASTER_LARGE_BARRACKS_PLANS=[
  {
    "biome": "enchanted-forest",
    "variant": 1,
    "w": 112,
    "d": 125,
    "aisle": 51,
    "mask": [
      [
        43,
        65,
        0,
        124
      ],
      [
        2,
        46,
        5,
        28
      ],
      [
        64,
        109,
        0,
        23
      ],
      [
        9,
        46,
        43,
        61
      ],
      [
        64,
        105,
        39,
        65
      ],
      [
        1,
        46,
        94,
        122
      ],
      [
        64,
        110,
        98,
        124
      ],
      [
        18,
        43,
        29,
        42
      ],
      [
        68,
        91,
        24,
        38
      ],
      [
        17,
        46,
        62,
        93
      ],
      [
        68,
        95,
        66,
        97
      ]
    ],
    "rooms": [
      [
        "west",
        "starroot-bunks",
        "bunks",
        [
          4,
          40,
          7,
          26
        ],
        17
      ],
      [
        "east",
        "moonleaf-mess",
        "mess",
        [
          68,
          107,
          2,
          21
        ],
        11
      ],
      [
        "west",
        "thornvault-armory",
        "armory",
        [
          11,
          40,
          45,
          59
        ],
        52
      ],
      [
        "east",
        "canopy-command",
        "duty",
        [
          68,
          103,
          41,
          63
        ],
        51
      ],
      [
        "west",
        "moss-rescue-ward",
        "infirmary",
        [
          3,
          40,
          96,
          120
        ],
        108
      ],
      [
        "east",
        "lantern-drill-gallery",
        "drill",
        [
          68,
          108,
          100,
          122
        ],
        112
      ],
      [
        "west",
        "rootchart-planning",
        "planning",
        [
          21,
          40,
          32,
          40
        ],
        36
      ],
      [
        "east",
        "starbeacon-signal",
        "signal",
        [
          71,
          89,
          27,
          36
        ],
        31
      ]
    ],
    "voids": [
      [
        22,
        29,
        69,
        80
      ],
      [
        75,
        84,
        73,
        83
      ],
      [
        44,
        47,
        67,
        76
      ],
      [
        62,
        65,
        84,
        91
      ],
      [
        18,
        24,
        85,
        91
      ],
      [
        89,
        94,
        88,
        94
      ]
    ],
    "roofBands": [
      8,
      5,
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
        121,
        7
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
    "title": "Starroot Eight-Wing Canopy Citadel",
    "roofStyle": "starroot-eight-canopy-ridges-and-six-lantern-courts",
    "wall": "pack2:015",
    "floor": "pack2:013",
    "roof": "pack3:023",
    "post": "pack2:022",
    "trim": "pack5:079"
  },
  {
    "biome": "temperate",
    "variant": 2,
    "w": 142,
    "d": 106,
    "aisle": 67,
    "mask": [
      [
        59,
        81,
        0,
        105
      ],
      [
        1,
        61,
        4,
        23
      ],
      [
        80,
        139,
        12,
        31
      ],
      [
        12,
        61,
        42,
        60
      ],
      [
        80,
        128,
        43,
        64
      ],
      [
        3,
        61,
        82,
        104
      ],
      [
        80,
        140,
        87,
        105
      ],
      [
        24,
        59,
        24,
        41
      ],
      [
        84,
        107,
        32,
        42
      ],
      [
        21,
        61,
        61,
        81
      ],
      [
        84,
        112,
        65,
        86
      ]
    ],
    "rooms": [
      [
        "west",
        "oakspire-bunks",
        "bunks",
        [
          3,
          55,
          6,
          21
        ],
        13
      ],
      [
        "east",
        "riverhearth-mess",
        "mess",
        [
          84,
          137,
          14,
          29
        ],
        21
      ],
      [
        "west",
        "steelward-armory",
        "armory",
        [
          14,
          55,
          44,
          58
        ],
        51
      ],
      [
        "east",
        "crossriver-command",
        "duty",
        [
          84,
          126,
          45,
          62
        ],
        54
      ],
      [
        "west",
        "field-infirmary",
        "infirmary",
        [
          5,
          55,
          84,
          102
        ],
        94
      ],
      [
        "east",
        "longbow-drill-gallery",
        "drill",
        [
          84,
          138,
          89,
          103
        ],
        96
      ],
      [
        "west",
        "bridge-planning",
        "planning",
        [
          27,
          55,
          27,
          39
        ],
        34
      ],
      [
        "east",
        "signal-gallery",
        "signal",
        [
          87,
          105,
          34,
          40
        ],
        37
      ]
    ],
    "voids": [
      [
        28,
        39,
        64,
        72
      ],
      [
        89,
        99,
        70,
        78
      ],
      [
        60,
        63,
        66,
        73
      ],
      [
        78,
        81,
        76,
        81
      ],
      [
        23,
        30,
        73,
        79
      ],
      [
        104,
        111,
        79,
        84
      ]
    ],
    "roofBands": [
      6,
      8,
      4,
      7,
      5,
      8,
      3,
      6
    ],
    "spurs": [
      [
        1,
        7
      ],
      [
        102,
        8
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
    "title": "Oakspire Eight-Wing Crossriver Keep",
    "roofStyle": "oakspire-wide-eight-crossriver-gables-and-six-light-courts",
    "wall": "pack1:002",
    "floor": "pack1:007",
    "roof": "pack3:023",
    "post": "pack2:015",
    "trim": "pack5:079"
  },
  {
    "biome": "desert",
    "variant": 2,
    "w": 101,
    "d": 143,
    "aisle": 46,
    "mask": [
      [
        38,
        60,
        0,
        142
      ],
      [
        2,
        41,
        9,
        35
      ],
      [
        59,
        98,
        0,
        25
      ],
      [
        7,
        41,
        47,
        69
      ],
      [
        59,
        94,
        43,
        74
      ],
      [
        1,
        41,
        110,
        140
      ],
      [
        59,
        99,
        114,
        142
      ],
      [
        14,
        38,
        36,
        46
      ],
      [
        63,
        82,
        26,
        42
      ],
      [
        11,
        41,
        70,
        109
      ],
      [
        62,
        85,
        75,
        113
      ]
    ],
    "rooms": [
      [
        "west",
        "sunmarrow-bunks",
        "bunks",
        [
          4,
          35,
          11,
          33
        ],
        21
      ],
      [
        "east",
        "saffron-mess",
        "mess",
        [
          63,
          96,
          2,
          23
        ],
        13
      ],
      [
        "west",
        "glassward-armory",
        "armory",
        [
          9,
          35,
          49,
          67
        ],
        57
      ],
      [
        "east",
        "oasis-command",
        "duty",
        [
          63,
          92,
          45,
          72
        ],
        58
      ],
      [
        "west",
        "caravan-infirmary",
        "infirmary",
        [
          3,
          35,
          112,
          138
        ],
        125
      ],
      [
        "east",
        "spear-drill-hall",
        "drill",
        [
          63,
          97,
          116,
          140
        ],
        129
      ],
      [
        "west",
        "dunechart-planning",
        "planning",
        [
          17,
          35,
          38,
          44
        ],
        41
      ],
      [
        "east",
        "sunmirror-signal",
        "signal",
        [
          66,
          80,
          29,
          40
        ],
        34
      ]
    ],
    "voids": [
      [
        16,
        26,
        78,
        88
      ],
      [
        68,
        77,
        83,
        93
      ],
      [
        39,
        42,
        80,
        89
      ],
      [
        57,
        60,
        96,
        105
      ],
      [
        12,
        19,
        98,
        105
      ],
      [
        79,
        84,
        100,
        109
      ]
    ],
    "roofBands": [
      7,
      5,
      8,
      4,
      6,
      8,
      3,
      5
    ],
    "spurs": [
      [
        1,
        8
      ],
      [
        139,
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
    "title": "Sunmarrow Eight-Wing Oasis Bastion",
    "roofStyle": "sunmarrow-long-eight-sandstone-ridges-and-six-shade-courts",
    "wall": "pack5:080",
    "floor": "pack1:007",
    "roof": "pack3:025",
    "post": "pack1:010",
    "trim": "pack5:080"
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
  implementation:'THEORETICAL_3B_MASTER_LARGE_VARIANT1_AND_2_ONLY; no integration, shared code, saves or production registration'
 };
 validateBlueprint(bp,ASSET_CATALOG);return bp;
}
export function getMasterSession24Barracks(){return plans.map(create);}
