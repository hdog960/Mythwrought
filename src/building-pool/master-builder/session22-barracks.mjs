// Master session 22: final three original medium variant4 plans; protected coordinate compiler retained.
import {assertSlot} from '../roadmap-3b/roster.mjs';
import {ASSET_CATALOG} from '../roadmap-3b/assets.mjs';
import {validateBlueprint} from '../roadmap-3b/contract.mjs';
const B=(x,y,z,width,height,depth)=>({x,y,z,width,height,depth});
const key=(x,y,z)=>x+','+y+','+z,flat=(x,z)=>x+','+z;

export const MASTER_MEDIUM_BARRACKS_PLANS=Object.freeze([
  {
    "biome": "snow",
    "variant": 4,
    "w": 104,
    "d": 82,
    "aisle": 50,
    "mask": [
      [
        44,
        60,
        0,
        81
      ],
      [
        2,
        46,
        3,
        17
      ],
      [
        59,
        101,
        13,
        31
      ],
      [
        8,
        46,
        28,
        43
      ],
      [
        59,
        96,
        41,
        56
      ],
      [
        1,
        46,
        62,
        81
      ],
      [
        59,
        102,
        66,
        81
      ],
      [
        18,
        44,
        18,
        27
      ],
      [
        62,
        79,
        32,
        40
      ],
      [
        15,
        44,
        44,
        61
      ],
      [
        62,
        83,
        57,
        65
      ]
    ],
    "rooms": [
      [
        "west",
        "icehaven-bunks",
        "bunks",
        [
          4,
          42,
          5,
          15
        ],
        10
      ],
      [
        "east",
        "winterhearth-mess",
        "mess",
        [
          63,
          99,
          15,
          29
        ],
        22
      ],
      [
        "west",
        "frostguard-armory",
        "armory",
        [
          10,
          42,
          30,
          41
        ],
        35
      ],
      [
        "east",
        "avalanche-command",
        "duty",
        [
          63,
          94,
          43,
          54
        ],
        48
      ],
      [
        "west",
        "rescue-ward",
        "infirmary",
        [
          3,
          42,
          64,
          79
        ],
        70
      ],
      [
        "east",
        "ice-drill-gallery",
        "drill",
        [
          63,
          100,
          68,
          79
        ],
        74
      ]
    ],
    "voids": [
      [
        21,
        29,
        20,
        24
      ],
      [
        65,
        73,
        34,
        38
      ],
      [
        20,
        29,
        49,
        55
      ],
      [
        68,
        75,
        59,
        63
      ],
      [
        45,
        47,
        20,
        25
      ],
      [
        57,
        60,
        60,
        64
      ]
    ],
    "roofBands": [
      7,
      4,
      6,
      2,
      5,
      3
    ],
    "spurs": [
      [
        1,
        6
      ],
      [
        78,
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
    "title": "Icehaven Six-Court Hearthguard Garrison",
    "roofStyle": "icehaven-wide-sheltered-snow-ridges-and-six-open-courts",
    "wall": "pack1:002",
    "floor": "pack5:081",
    "roof": "pack3:025",
    "post": "pack2:015",
    "trim": "pack5:081"
  },
  {
    "biome": "enchanted-forest",
    "variant": 4,
    "w": 73,
    "d": 108,
    "aisle": 33,
    "mask": [
      [
        27,
        43,
        0,
        107
      ],
      [
        1,
        29,
        7,
        29
      ],
      [
        42,
        70,
        0,
        18
      ],
      [
        5,
        29,
        40,
        57
      ],
      [
        42,
        69,
        35,
        58
      ],
      [
        2,
        29,
        75,
        105
      ],
      [
        42,
        71,
        84,
        107
      ],
      [
        11,
        27,
        30,
        39
      ],
      [
        45,
        57,
        19,
        34
      ],
      [
        10,
        28,
        58,
        74
      ],
      [
        44,
        59,
        59,
        83
      ]
    ],
    "rooms": [
      [
        "west",
        "starwillow-bunks",
        "bunks",
        [
          3,
          25,
          9,
          27
        ],
        19
      ],
      [
        "east",
        "glowroot-mess",
        "mess",
        [
          46,
          68,
          2,
          16
        ],
        9
      ],
      [
        "west",
        "thorn-armory",
        "armory",
        [
          7,
          25,
          42,
          55
        ],
        48
      ],
      [
        "east",
        "lantern-command",
        "duty",
        [
          46,
          67,
          37,
          56
        ],
        46
      ],
      [
        "west",
        "moss-rescue-ward",
        "infirmary",
        [
          4,
          25,
          77,
          103
        ],
        90
      ],
      [
        "east",
        "canopy-drill-hall",
        "drill",
        [
          46,
          69,
          86,
          105
        ],
        97
      ]
    ],
    "voids": [
      [
        13,
        19,
        32,
        37
      ],
      [
        47,
        52,
        23,
        29
      ],
      [
        13,
        20,
        64,
        70
      ],
      [
        47,
        54,
        65,
        73
      ],
      [
        28,
        30,
        63,
        69
      ],
      [
        40,
        43,
        77,
        81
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
        6
      ],
      [
        104,
        7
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
    "title": "Starwillow Six-Court Lantern Bastion",
    "roofStyle": "starwillow-long-offset-canopy-roofs-and-six-light-courts",
    "wall": "pack2:015",
    "floor": "pack2:013",
    "roof": "pack3:023",
    "post": "pack2:022",
    "trim": "pack5:079"
  },
  {
    "biome": "mountain",
    "variant": 4,
    "w": 106,
    "d": 85,
    "aisle": 50,
    "mask": [
      [
        42,
        62,
        0,
        84
      ],
      [
        1,
        44,
        1,
        18
      ],
      [
        61,
        103,
        20,
        35
      ],
      [
        8,
        44,
        29,
        46
      ],
      [
        61,
        96,
        43,
        58
      ],
      [
        3,
        44,
        66,
        83
      ],
      [
        61,
        104,
        70,
        84
      ],
      [
        19,
        42,
        19,
        28
      ],
      [
        65,
        83,
        36,
        42
      ],
      [
        18,
        43,
        47,
        65
      ],
      [
        65,
        84,
        59,
        69
      ]
    ],
    "rooms": [
      [
        "west",
        "stonecrown-bunks",
        "bunks",
        [
          3,
          40,
          3,
          16
        ],
        10
      ],
      [
        "east",
        "ridgehearth-mess",
        "mess",
        [
          65,
          101,
          22,
          33
        ],
        27
      ],
      [
        "west",
        "basalt-armory",
        "armory",
        [
          10,
          40,
          31,
          44
        ],
        37
      ],
      [
        "east",
        "summit-command",
        "duty",
        [
          65,
          94,
          45,
          56
        ],
        50
      ],
      [
        "west",
        "cliff-rescue-ward",
        "infirmary",
        [
          5,
          40,
          68,
          81
        ],
        74
      ],
      [
        "east",
        "rope-drill-gallery",
        "drill",
        [
          65,
          102,
          72,
          82
        ],
        77
      ]
    ],
    "voids": [
      [
        23,
        31,
        21,
        26
      ],
      [
        68,
        76,
        37,
        40
      ],
      [
        23,
        32,
        51,
        58
      ],
      [
        70,
        78,
        62,
        67
      ],
      [
        43,
        45,
        21,
        26
      ],
      [
        59,
        62,
        63,
        67
      ]
    ],
    "roofBands": [
      4,
      7,
      6,
      3,
      5,
      2
    ],
    "spurs": [
      [
        1,
        7
      ],
      [
        81,
        6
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
    "title": "Stonecrown Six-Court Ridge Garrison",
    "roofStyle": "stonecrown-wide-cross-ridge-crowns-and-six-rescue-courts",
    "wall": "pack1:002",
    "floor": "pack1:007",
    "roof": "pack3:025",
    "post": "pack1:010",
    "trim": "pack5:079"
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

export function getMasterSession22Barracks(){return MASTER_MEDIUM_BARRACKS_PLANS.map(create);}
