// Master S39: final command-wing variant2 and variant3 covered upper signal galleries.
// Static construction only. No gate actuator, world placement or game registration.
import {assertSlot} from '../roadmap-3b/roster.mjs';
import {ASSET_CATALOG} from '../roadmap-3b/assets.mjs';
import {validateBlueprint} from '../roadmap-3b/contract.mjs';
export const MASTER_GATEHOUSE_PLANS=Object.freeze([
  {
    "biome": "mountain",
    "variant": 2,
    "title": "Granitecrest Crossridge Command Gatehouse",
    "w": 153,
    "d": 67,
    "gate": 78,
    "gateWidth": 8,
    "run": 54,
    "start": 13,
    "steps": 20,
    "mask": [
      [
        35,
        116,
        0,
        66
      ],
      [
        0,
        40,
        0,
        13
      ],
      [
        112,
        152,
        51,
        66
      ],
      [
        112,
        146,
        24,
        40
      ],
      [
        5,
        39,
        26,
        45
      ],
      [
        4,
        40,
        48,
        60
      ]
    ],
    "wall": "biome130:101",
    "floor": "pack1:007",
    "roof": "pack3:025",
    "trim": "pack3:071",
    "crest": 4,
    "lookoutX": 145,
    "frontX": 9,
    "midX": 139,
    "midOtherX": 12,
    "rooms": [
      {
        "id": "inspection",
        "kind": "ridge-inspection",
        "x": 90,
        "z": 7,
        "w": 22,
        "d": 9
      },
      {
        "id": "armory",
        "kind": "equipment-store",
        "x": 90,
        "z": 53,
        "w": 22,
        "d": 9
      },
      {
        "id": "muster",
        "kind": "guard-muster",
        "x": 12,
        "z": 37,
        "w": 21,
        "d": 8
      },
      {
        "id": "command",
        "kind": "command-room",
        "x": 10,
        "z": 51,
        "w": 22,
        "d": 8
      }
    ]
  },
  {
    "biome": "temperate",
    "variant": 3,
    "title": "Alderwatch Signal-Court Gatehouse",
    "w": 113,
    "d": 115,
    "gate": 51,
    "gateWidth": 9,
    "run": 34,
    "start": 20,
    "steps": 23,
    "mask": [
      [
        29,
        83,
        0,
        114
      ],
      [
        0,
        35,
        0,
        23
      ],
      [
        78,
        112,
        92,
        114
      ],
      [
        78,
        110,
        31,
        53
      ],
      [
        0,
        35,
        36,
        59
      ],
      [
        9,
        35,
        73,
        96
      ],
      [
        78,
        102,
        8,
        22
      ]
    ],
    "wall": "pack1:002",
    "floor": "pack1:007",
    "roof": "pack3:023",
    "trim": "pack2:015",
    "crest": 4,
    "lookoutX": 105,
    "frontX": 6,
    "midX": 102,
    "midOtherX": 7,
    "rooms": [
      {
        "id": "inspection",
        "kind": "inspection-hall",
        "x": 63,
        "z": 9,
        "w": 17,
        "d": 12
      },
      {
        "id": "armory",
        "kind": "equipment-store",
        "x": 63,
        "z": 99,
        "w": 17,
        "d": 10
      },
      {
        "id": "muster",
        "kind": "guard-muster",
        "x": 6,
        "z": 49,
        "w": 21,
        "d": 9
      },
      {
        "id": "command",
        "kind": "command-room",
        "x": 13,
        "z": 80,
        "w": 20,
        "d": 10
      },
      {
        "id": "dispatch",
        "kind": "dispatch-room",
        "x": 63,
        "z": 66,
        "w": 16,
        "d": 11
      }
    ],
    "gallery": {
      "x": 65,
      "z": 63,
      "w": 14,
      "d": 9
    }
  },
  {
    "biome": "desert",
    "variant": 3,
    "title": "Sunscar Far-Horizon Signal Bastion",
    "w": 171,
    "d": 73,
    "gate": 79,
    "gateWidth": 9,
    "run": 58,
    "start": 10,
    "steps": 21,
    "mask": [
      [
        48,
        119,
        0,
        72
      ],
      [
        114,
        170,
        0,
        17
      ],
      [
        0,
        54,
        56,
        72
      ],
      [
        114,
        163,
        23,
        40
      ],
      [
        8,
        54,
        25,
        45
      ],
      [
        16,
        54,
        46,
        59
      ],
      [
        112,
        143,
        50,
        64
      ]
    ],
    "wall": "pack5:080",
    "floor": "pack1:007",
    "roof": "pack3:025",
    "trim": "pack1:010",
    "crest": 4,
    "lookoutX": 9,
    "frontX": 160,
    "midX": 155,
    "midOtherX": 15,
    "rooms": [
      {
        "id": "inspection",
        "kind": "caravan-inspection",
        "x": 93,
        "z": 6,
        "w": 22,
        "d": 10
      },
      {
        "id": "armory",
        "kind": "equipment-store",
        "x": 93,
        "z": 58,
        "w": 20,
        "d": 10
      },
      {
        "id": "muster",
        "kind": "guard-muster",
        "x": 16,
        "z": 36,
        "w": 27,
        "d": 8
      },
      {
        "id": "command",
        "kind": "command-room",
        "x": 22,
        "z": 50,
        "w": 25,
        "d": 8
      },
      {
        "id": "dispatch",
        "kind": "dispatch-room",
        "x": 93,
        "z": 46,
        "w": 19,
        "d": 8
      }
    ],
    "gallery": {
      "x": 97,
      "z": 43,
      "w": 17,
      "d": 9
    }
  }
]);
const B=(x,y,z,width,height,depth)=>({x,y,z,width,height,depth});
const K=(x,y,z)=>[x,y,z].join(','),G=(x,z)=>[x,z].join(',');
function build(p){
 const {w,d,gate,gateWidth,run,start,steps}=p,H=steps+12,land=start+steps,Y=steps+1;
 const id=assertSlot('gatehouse',p.biome,'medium',p.variant),foot=new Set(),occupied=new Map(),modules=new Map();
 for(const [a,b,c,e] of p.mask)for(let x=a;x<=b;x++)for(let z=c;z<=e;z++)foot.add(G(x,z));
 const stair=(x,z)=>x>=run&&x<run+2&&z>=start&&z<land;
 const route=[B(gate,2,0,gateWidth,4,d),B(run,2,start-1,gate+gateWidth-run,3,1),
  ...Array.from({length:steps},(_,i)=>B(run,2+i,start+i,2,3,1)),
  B(run,Y,land,gate+gateWidth-run,3,2),B(gate,Y,land,gateWidth,3,d-land-2),B(Math.min(gate,p.lookoutX),Y,d-3,Math.abs(gate-p.lookoutX)+2,3,2),
  B(gate,Y,2,gateWidth,3,land-2),B(Math.min(gate,p.frontX),Y,2,Math.abs(gate-p.frontX)+2,3,2),
  ...(p.midX===undefined?[]:[B(Math.min(gate,p.midX),Y,land,Math.abs(gate-p.midX)+2,3,2)]),
  ...(p.midOtherX===undefined?[]:[B(Math.min(gate,p.midOtherX),Y,land,Math.abs(gate-p.midOtherX)+2,3,2)]),
  B(gate+gateWidth,2,land+1,6,3,3),B(gate,2,land+1,gateWidth+6,3,1)];
 const roomBounds=p.rooms.map(r=>B(r.x,2,r.z,r.w,3,r.d));
 for(const r of p.rooms){route.push(B(r.x,2,r.z,r.w,3,r.d),B(Math.min(gate,r.x),2,r.z,Math.max(gate,r.x)+2-Math.min(gate,r.x),3,1));}
 const gallery=p.gallery?B(p.gallery.x,Y,p.gallery.z,p.gallery.w,3,p.gallery.d):null;
 if(gallery)route.push(gallery,B(gate,Y,gallery.z,gallery.x-gate+2,3,1));
 const reserved=(x,y,z)=>route.some(c=>x>=c.x&&x<c.x+c.width&&y>=c.y&&y<c.y+c.height&&z>=c.z&&z<c.z+c.depth);
 function put(role,x,y,z,ref){if(!ASSET_CATALOG[ref]||x<0||x>=w||z<0||z>=d||y<0||y>=H)throw Error(id+' invalid cell '+K(x,y,z));if(!foot.has(G(x,z))||reserved(x,y,z)||occupied.has(K(x,y,z)))return false;occupied.set(K(x,y,z),role);if(!modules.has(role))modules.set(role,[]);modules.get(role).push([x,y,z,ref]);return true;}
 for(const f of foot){const[x,z]=f.split(',').map(Number);put('foundation',x,0,z,'builtin:stone');if(!stair(x,z))put('floor',x,1,z,p.floor);}
 for(let i=0;i<steps;i++)for(let x=run;x<run+2;x++){for(let y=1;y<1+i;y++)put('stair-support',x,y,start+i,p.wall);if(!put('stair',x,1+i,start+i,'pack1:008'))throw Error('stair missing');}
 for(const f of foot){const[x,z]=f.split(',').map(Number),edge=[[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>!foot.has(G(x+a,z+b)));
  if(edge||x===gate-1||x===gate+gateWidth)for(let y=2;y<steps;y++)put('wall',x,y,z,p.wall);
  if(!stair(x,z))put('roof',x,steps,z,p.floor);
  if(edge){for(let y=Y;y<Y+2;y++)if((x+z)%3!==0||y===Y)put('battlement',x,y,z,'pack3:070');}
 }
 // Partition each functional wing with physical masonry and an open two-cell access portal.
 for(const r of p.rooms){for(let x=r.x-1;x<=r.x+r.w;x++)for(let z=r.z-1;z<=r.z+r.d;z++)if(x===r.x-1||x===r.x+r.w||z===r.z-1||z===r.z+r.d)for(let y=2;y<5;y++)put('guard-partition',x,y,z,p.wall);}
 if(gallery){const r=p.gallery;for(let x=r.x-1;x<=r.x+r.w;x++)for(let z=r.z-1;z<=r.z+r.d;z++){if(x===r.x-1||x===r.x+r.w||z===r.z-1||z===r.z+r.d)for(let y=Y;y<Y+3;y++)put('signal-gallery-wall',x,y,z,p.wall);put('signal-gallery-roof',x,Y+3,z,p.roof);}}
 // Actual corner watch shelters with solid connected roof masses, distinct wing locations.
 for(const [a,b,c,e] of [p.mask[1],p.mask[2],...(p.midX===undefined?[]:[p.mask[3]]),...(p.midOtherX===undefined?[]:[p.mask[4]])]){const x0=a+1,x1=a+5,z0=c+1,z1=c+5;
  for(const x of [x0,x1])for(const z of [z0,z1])for(let y=Y;y<Y+4;y++)put('upper-support',x,y,z,p.trim);
  for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++){const rise=Math.min(p.crest,Math.min(x-x0,x1-x));for(let y=Y+4;y<=Y+4+rise;y++)put('watch-shelter',x,y,z,p.roof);}
 }
 if(!put('equipment-store',gate+gateWidth+7,2,land+1,'pack4:057'))throw Error(id+' missing supply cache');
 const nodes=[{id:'south',x:gate,y:2,z:d-1},{id:'north',x:gate,y:2,z:0},{id:'base-turn',x:gate,y:2,z:start-1},{id:'base',x:run,y:2,z:start-1},...Array.from({length:steps},(_,i)=>({id:'step-'+i,x:run,y:2+i,z:start+i})),{id:'landing',x:run,y:Y,z:land},{id:'upper-turn',x:gate,y:Y,z:land},{id:'upper-lookout',x:gate,y:Y,z:d-3},{id:'wing-lookout',x:p.lookoutX,y:Y,z:d-3},{id:'front-turn',x:gate,y:Y,z:2},{id:'front-lookout',x:p.frontX,y:Y,z:2},...(p.midX===undefined?[]:[{id:'mid-lookout',x:p.midX,y:Y,z:land}]),...(p.midOtherX===undefined?[]:[{id:'opposite-mid-lookout',x:p.midOtherX,y:Y,z:land}]),{id:'guard-turn',x:gate,y:2,z:land+1},{id:'guard',x:gate+gateWidth,y:2,z:land+1},...p.rooms.flatMap(r=>[{id:r.id+'-turn',x:gate,y:2,z:r.z},{id:r.id,x:r.x,y:2,z:r.z}]),...(gallery?[{id:'signal-turn',x:gate,y:Y,z:gallery.z},{id:'signal-gallery',x:gallery.x,y:Y,z:gallery.z}]:[])].map(n=>({...n,width:2,headroom:3}));
 const edges=[['south','north','level'],['south','base-turn','level'],['base-turn','base','level'],['base','step-0','level'],...Array.from({length:steps-1},(_,i)=>['step-'+i,'step-'+(i+1),'stair']),['step-'+(steps-1),'landing','level'],['landing','upper-turn','level'],['upper-turn','upper-lookout','level'],['upper-lookout','wing-lookout','level'],['upper-turn','front-turn','level'],['front-turn','front-lookout','level'],...(p.midX===undefined?[]:[['upper-turn','mid-lookout','level']]),...(p.midOtherX===undefined?[]:[['upper-turn','opposite-mid-lookout','level']]),['south','guard-turn','level'],['guard-turn','guard','level'],...p.rooms.flatMap(r=>[['south',r.id+'-turn','level'],[r.id+'-turn',r.id,'level']]),...(gallery?[['upper-turn','signal-turn','level'],['signal-turn','signal-gallery','level']]:[])].map(([from,to,kind])=>({from,to,kind}));
 const bp={id,type:'gatehouse',biome:p.biome,size:'medium',variant:p.variant,status:'theoretical',activated:false,envelope:B(0,0,0,w,H,d),modules:[...modules].map(([role,cells])=>({id:role+'-01',role,cells})),clearances:route,openings:[{id:'south-gate',facing:'south',x:gate,y:2,z:d-1,width:gateWidth,height:4},{id:'north-gate',facing:'north',x:gate,y:2,z:0,width:gateWidth,height:4}],spaces:[{id:'through-gateway',kind:'gateway',bounds:route[0],accessNode:'south'},{id:'guard-room',kind:'guard-access',bounds:route[steps+9],accessNode:'guard'},{id:'upper-walkway',kind:'battlement',bounds:route[steps+3],accessNode:'upper-lookout'},{id:'forward-sentry-deck',kind:'battlement',bounds:route[steps+6],accessNode:'front-lookout'},...(p.midX===undefined?[]:[{id:'middle-sentry-deck',kind:'battlement',bounds:route[steps+7],accessNode:'mid-lookout'}]),...(p.midOtherX===undefined?[]:[{id:'opposite-sentry-deck',kind:'battlement',bounds:route[steps+8],accessNode:'opposite-mid-lookout'}]),...p.rooms.map((r,i)=>({id:r.id,kind:r.kind,bounds:roomBounds[i],accessNode:r.id})),...(gallery?[{id:'signal-gallery',kind:'covered-signal-gallery',bounds:gallery,accessNode:'signal-gallery'}]:[])],navigation:{entry:'south',nodes,edges},features:[{name:'through gateway',position:[gate,2,0],assetRef:p.floor},{name:'stair access',position:[run,2,start],assetRef:'pack1:008'},{name:'supply cache',position:[gate+gateWidth+7,2,land+1],assetRef:'pack4:057'},{name:'future movable gate',position:[gate,2,d-1],assetRef:null,unresolvedDependency:'Gate actuator and guard staffing are not implemented'}],architecture:{kind:p.title,physicalGateway:true,stairSteps:steps,roofStyle:p.roof,creatorApproved:false,worldPlaced:false,perCellYawResolved:false},dependencies:['pack1:008','pack4:057','actual stair and gate collision qualification pending'],implementation:'THEORETICAL_MASTER_GATEHOUSE_SOURCE_ONLY'};
 validateBlueprint(bp,ASSET_CATALOG);return bp;
}
export function getMasterSession39Gatehouses(){return MASTER_GATEHOUSE_PLANS.map(build);}
