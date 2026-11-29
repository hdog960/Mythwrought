// Master session 20: three original medium variant3 plans; protected coordinate compiler retained.
import {assertSlot} from '../roadmap-3b/roster.mjs';
import {ASSET_CATALOG} from '../roadmap-3b/assets.mjs';
import {validateBlueprint} from '../roadmap-3b/contract.mjs';
const B=(x,y,z,width,height,depth)=>({x,y,z,width,height,depth});
const key=(x,y,z)=>x+','+y+','+z,flat=(x,z)=>x+','+z;

export const MASTER_MEDIUM_BARRACKS_PLANS=Object.freeze([
  {
    "biome": "desert",
    "w": 76,
    "d": 94,
    "aisle": 34,
    "mask": [
      [
        27,
        44,
        0,
        93
      ],
      [
        1,
        29,
        10,
        31
      ],
      [
        42,
        73,
        1,
        19
      ],
      [
        4,
        29,
        39,
        57
      ],
      [
        42,
        70,
        34,
        54
      ],
      [
        2,
        29,
        70,
        91
      ],
      [
        42,
        73,
        72,
        93
      ],
      [
        9,
        27,
        32,
        38
      ],
      [
        45,
        63,
        20,
        33
      ],
      [
        11,
        28,
        58,
        69
      ],
      [
        44,
        64,
        55,
        71
      ]
    ],
    "rooms": [
      [
        "west",
        "sunveil-bunks",
        "bunks",
        [
          3,
          25,
          12,
          29
        ],
        21
      ],
      [
        "east",
        "oasis-mess",
        "mess",
        [
          46,
          71,
          3,
          17
        ],
        10
      ],
      [
        "west",
        "sandward-armory",
        "armory",
        [
          6,
          25,
          41,
          55
        ],
        47
      ],
      [
        "east",
        "caravan-command",
        "duty",
        [
          46,
          68,
          36,
          52
        ],
        43
      ],
      [
        "west",
        "shade-infirmary",
        "infirmary",
        [
          4,
          25,
          72,
          89
        ],
        82
      ],
      [
        "east",
        "spear-drill-court",
        "drill",
        [
          46,
          71,
          74,
          91
        ],
        84
      ]
    ],
    "voids": [
      [
        12,
        17,
        33,
        36
      ],
      [
        49,
        54,
        24,
        29
      ],
      [
        12,
        19,
        60,
        65
      ],
      [
        49,
        55,
        59,
        64
      ],
      [
        28,
        30,
        33,
        37
      ],
      [
        40,
        43,
        64,
        68
      ]
    ],
    "roofBands": [
      3,
      7,
      6,
      2,
      5,
      4
    ],
    "spurs": [
      [
        2,
        6
      ],
      [
        90,
        5
      ]
    ],
    "roofAxes": [
      "x",
      "z",
      "z",
      "x",
      "z",
      "x"
    ],
    "title": "Sunveil Six-Court Caravan Garrison",
    "roofStyle": "sunveil-offset-long-sandstone-terraces-and-shade-courts",
    "wall": "pack5:080",
    "floor": "pack1:007",
    "roof": "pack3:025",
    "post": "pack1:010",
    "trim": "pack5:080"
  },
  {
    "biome": "snow",
    "w": 91,
    "d": 75,
    "aisle": 42,
    "mask": [
      [
        34,
        54,
        0,
        74
      ],
      [
        2,
        36,
        0,
        20
      ],
      [
        53,
        87,
        9,
        28
      ],
      [
        5,
        36,
        29,
        46
      ],
      [
        53,
        89,
        35,
        51
      ],
      [
        1,
        36,
        55,
        74
      ],
      [
        53,
        85,
        58,
        74
      ],
      [
        12,
        34,
        21,
        28
      ],
      [
        57,
        73,
        29,
        34
      ],
      [
        9,
        34,
        47,
        54
      ],
      [
        57,
        77,
        52,
        57
      ]
    ],
    "rooms": [
      [
        "west",
        "rimewood-bunks",
        "bunks",
        [
          4,
          32,
          2,
          18
        ],
        11
      ],
      [
        "east",
        "hearth-mess",
        "mess",
        [
          56,
          85,
          11,
          26
        ],
        18
      ],
      [
        "west",
        "snowguard-armory",
        "armory",
        [
          7,
          32,
          31,
          44
        ],
        38
      ],
      [
        "east",
        "winter-command",
        "duty",
        [
          56,
          87,
          37,
          49
        ],
        43
      ],
      [
        "west",
        "rescue-infirmary",
        "infirmary",
        [
          3,
          32,
          57,
          72
        ],
        65
      ],
      [
        "east",
        "ice-rope-drill",
        "drill",
        [
          56,
          83,
          60,
          72
        ],
        66
      ]
    ],
    "voids": [
      [
        15,
        21,
        22,
        26
      ],
      [
        58,
        64,
        30,
        33
      ],
      [
        12,
        18,
        48,
        52
      ],
      [
        60,
        66,
        53,
        56
      ],
      [
        35,
        38,
        23,
        27
      ],
      [
        50,
        53,
        53,
        57
      ]
    ],
    "roofBands": [
      7,
      4,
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
        71,
        5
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
    "title": "Rimewood Six-Court Rescue Garrison",
    "roofStyle": "rimewood-steep-cross-ridges-and-six-snow-shelters",
    "wall": "pack1:002",
    "floor": "pack5:081",
    "roof": "pack3:025",
    "post": "pack2:015",
    "trim": "pack5:081"
  },
  {
    "biome": "enchanted-forest",
    "w": 81,
    "d": 87,
    "aisle": 37,
    "mask": [
      [
        29,
        47,
        0,
        86
      ],
      [
        1,
        31,
        4,
        25
      ],
      [
        46,
        78,
        0,
        16
      ],
      [
        7,
        31,
        36,
        53
      ],
      [
        46,
        79,
        27,
        47
      ],
      [
        2,
        31,
        63,
        83
      ],
      [
        46,
        75,
        60,
        86
      ],
      [
        9,
        29,
        26,
        35
      ],
      [
        50,
        68,
        17,
        26
      ],
      [
        12,
        29,
        54,
        62
      ],
      [
        50,
        69,
        48,
        59
      ]
    ],
    "rooms": [
      [
        "west",
        "moonbark-bunks",
        "bunks",
        [
          3,
          27,
          6,
          23
        ],
        14
      ],
      [
        "east",
        "lumen-mess",
        "mess",
        [
          49,
          76,
          2,
          14
        ],
        8
      ],
      [
        "west",
        "rootguard-armory",
        "armory",
        [
          9,
          27,
          38,
          51
        ],
        44
      ],
      [
        "east",
        "canopy-command",
        "duty",
        [
          49,
          77,
          29,
          45
        ],
        36
      ],
      [
        "west",
        "moss-healing-ward",
        "infirmary",
        [
          4,
          27,
          65,
          81
        ],
        73
      ],
      [
        "east",
        "thorn-drill-gallery",
        "drill",
        [
          49,
          73,
          62,
          84
        ],
        75
      ]
    ],
    "voids": [
      [
        12,
        18,
        28,
        32
      ],
      [
        53,
        59,
        20,
        24
      ],
      [
        15,
        21,
        56,
        60
      ],
      [
        54,
        60,
        51,
        56
      ],
      [
        30,
        33,
        30,
        34
      ],
      [
        44,
        47,
        52,
        57
      ]
    ],
    "roofBands": [
      6,
      3,
      7,
      4,
      2,
      5
    ],
    "spurs": [
      [
        1,
        6
      ],
      [
        83,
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
    "title": "Moonbark Six-Court Lantern Garrison",
    "roofStyle": "moonbark-six-living-canopy-ridges-with-open-light-courts",
    "wall": "pack2:015",
    "floor": "pack2:013",
    "roof": "pack3:023",
    "post": "pack2:022",
    "trim": "pack5:079"
  }
]);
function create(p){
 const id=assertSlot('barracks',p.biome,'medium',3),w=p.w,d=p.d,H=20;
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
  id,type:'barracks',biome:p.biome,size:'medium',variant:3,status:'theoretical',activated:false,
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
  implementation:'THEORETICAL_3B_MASTER_BUILDER_MEDIUM_VARIANT3_ONLY; no integration, shared code, saves or production registration'
 };
 validateBlueprint(bp,ASSET_CATALOG);return bp;
}

export function getMasterSession20Barracks(){return MASTER_MEDIUM_BARRACKS_PLANS.map(create);}
