// Master S41: medium variant4 adds a second covered elevated command gallery and reserve room.
// Static construction only. No gate actuator, world placement or game registration.
import {assertSlot} from '../roadmap-3b/roster.mjs';
import {ASSET_CATALOG} from '../roadmap-3b/assets.mjs';
import {validateBlueprint} from '../roadmap-3b/contract.mjs';
export const MASTER_GATEHOUSE_PLANS=Object.freeze([
  {
    "biome": "temperate",
    "variant": 4,
    "title": "Greenmere Twin-Gallery Command Citadel",
    "w": 183,
    "d": 101,
    "gate": 93,
    "gateWidth": 10,
    "run": 67,
    "start": 19,
    "steps": 24,
    "mask": [
      [
        48,
        137,
        0,
        100
      ],
      [
        0,
        56,
        0,
        25
      ],
      [
        132,
        182,
        79,
        100
      ],
      [
        132,
        173,
        34,
        56
      ],
      [
        7,
        55,
        34,
        58
      ],
      [
        9,
        55,
        65,
        85
      ],
      [
        133,
        163,
        8,
        27
      ]
    ],
    "wall": "pack1:002",
    "floor": "pack1:007",
    "roof": "pack3:023",
    "trim": "pack2:015",
    "crest": 4,
    "lookoutX": 174,
    "frontX": 8,
    "midX": 163,
    "midOtherX": 14,
    "rooms": [
      {
        "id": "inspection",
        "kind": "inspection-hall",
        "x": 107,
        "z": 9,
        "w": 25,
        "d": 12
      },
      {
        "id": "armory",
        "kind": "equipment-store",
        "x": 109,
        "z": 83,
        "w": 25,
        "d": 12
      },
      {
        "id": "muster",
        "kind": "guard-muster",
        "x": 16,
        "z": 48,
        "w": 30,
        "d": 9
      },
      {
        "id": "command",
        "kind": "command-room",
        "x": 16,
        "z": 68,
        "w": 30,
        "d": 12
      },
      {
        "id": "dispatch",
        "kind": "dispatch-room",
        "x": 108,
        "z": 62,
        "w": 24,
        "d": 12
      },
      {
        "id": "reserve",
        "kind": "reserve-guard-room",
        "x": 16,
        "z": 11,
        "w": 29,
        "d": 11
      }
    ],
    "gallery": {
      "x": 110,
      "z": 60,
      "w": 20,
      "d": 12
    },
    "commandGallery": {
      "x": 17,
      "z": 69,
      "w": 28,
      "d": 12
    }
  },
  {
    "biome": "desert",
    "variant": 4,
    "title": "Emberglass Twin-Horizon Command Bastion",
    "w": 129,
    "d": 157,
    "gate": 57,
    "gateWidth": 10,
    "run": 37,
    "start": 32,
    "steps": 27,
    "mask": [
      [
        26,
        95,
        0,
        156
      ],
      [
        0,
        33,
        0,
        34
      ],
      [
        90,
        128,
        130,
        156
      ],
      [
        90,
        124,
        48,
        70
      ],
      [
        0,
        33,
        48,
        76
      ],
      [
        5,
        35,
        104,
        132
      ],
      [
        90,
        119,
        11,
        34
      ]
    ],
    "wall": "pack5:080",
    "floor": "pack1:007",
    "roof": "pack3:025",
    "trim": "pack1:010",
    "crest": 4,
    "lookoutX": 121,
    "frontX": 7,
    "midX": 115,
    "midOtherX": 7,
    "rooms": [
      {
        "id": "inspection",
        "kind": "caravan-inspection",
        "x": 70,
        "z": 14,
        "w": 21,
        "d": 14
      },
      {
        "id": "armory",
        "kind": "equipment-store",
        "x": 71,
        "z": 139,
        "w": 21,
        "d": 12
      },
      {
        "id": "muster",
        "kind": "guard-muster",
        "x": 7,
        "z": 66,
        "w": 20,
        "d": 10
      },
      {
        "id": "command",
        "kind": "command-room",
        "x": 10,
        "z": 111,
        "w": 20,
        "d": 13
      },
      {
        "id": "dispatch",
        "kind": "dispatch-room",
        "x": 70,
        "z": 92,
        "w": 20,
        "d": 14
      },
      {
        "id": "reserve",
        "kind": "reserve-guard-room",
        "x": 7,
        "z": 13,
        "w": 22,
        "d": 13
      }
    ],
    "gallery": {
      "x": 70,
      "z": 87,
      "w": 20,
      "d": 13
    },
    "commandGallery": {
      "x": 9,
      "z": 111,
      "w": 21,
      "d": 12
    }
  },
  {
    "biome": "snow",
    "variant": 4,
    "title": "Frostgate Twin-Ember Command Citadel",
    "w": 169,
    "d": 121,
    "gate": 74,
    "gateWidth": 10,
    "run": 49,
    "start": 24,
    "steps": 25,
    "mask": [
      [
        32,
        123,
        0,
        120
      ],
      [
        117,
        168,
        0,
        23
      ],
      [
        0,
        39,
        94,
        120
      ],
      [
        118,
        160,
        36,
        63
      ],
      [
        0,
        39,
        39,
        66
      ],
      [
        3,
        39,
        75,
        94
      ],
      [
        117,
        146,
        80,
        103
      ]
    ],
    "wall": "biome130:094",
    "floor": "pack1:007",
    "roof": "pack3:025",
    "trim": "pack1:010",
    "crest": 4,
    "lookoutX": 8,
    "frontX": 158,
    "midX": 152,
    "midOtherX": 8,
    "rooms": [
      {
        "id": "inspection",
        "kind": "sheltered-inspection",
        "x": 89,
        "z": 9,
        "w": 28,
        "d": 12
      },
      {
        "id": "armory",
        "kind": "equipment-store",
        "x": 89,
        "z": 104,
        "w": 29,
        "d": 11
      },
      {
        "id": "muster",
        "kind": "guard-muster",
        "x": 8,
        "z": 54,
        "w": 24,
        "d": 10
      },
      {
        "id": "command",
        "kind": "command-room",
        "x": 9,
        "z": 80,
        "w": 25,
        "d": 11
      },
      {
        "id": "dispatch",
        "kind": "dispatch-room",
        "x": 89,
        "z": 70,
        "w": 26,
        "d": 12
      },
      {
        "id": "reserve",
        "kind": "reserve-guard-room",
        "x": 126,
        "z": 10,
        "w": 29,
        "d": 10
      }
    ],
    "gallery": {
      "x": 94,
      "z": 70,
      "w": 23,
      "d": 12
    },
    "commandGallery": {
      "x": 9,
      "z": 80,
      "w": 24,
      "d": 11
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
 const commandGallery=B(p.commandGallery.x,Y,p.commandGallery.z,p.commandGallery.w,3,p.commandGallery.d);
 route.push(commandGallery,B(Math.min(gate,commandGallery.x),Y,commandGallery.z,Math.abs(gate-commandGallery.x)+2,3,1));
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
 {const r=p.commandGallery;for(let x=r.x-1;x<=r.x+r.w;x++)for(let z=r.z-1;z<=r.z+r.d;z++){if(x===r.x-1||x===r.x+r.w||z===r.z-1||z===r.z+r.d)for(let y=Y;y<Y+3;y++)put('command-gallery-wall',x,y,z,p.wall);put('command-gallery-roof',x,Y+3,z,p.roof);}}
 // Actual corner watch shelters with solid connected roof masses, distinct wing locations.
 for(const [a,b,c,e] of [p.mask[1],p.mask[2],...(p.midX===undefined?[]:[p.mask[3]]),...(p.midOtherX===undefined?[]:[p.mask[4]])]){const x0=a+1,x1=a+5,z0=c+1,z1=c+5;
  for(const x of [x0,x1])for(const z of [z0,z1])for(let y=Y;y<Y+4;y++)put('upper-support',x,y,z,p.trim);
  for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++){const rise=Math.min(p.crest,Math.min(x-x0,x1-x));for(let y=Y+4;y<=Y+4+rise;y++)put('watch-shelter',x,y,z,p.roof);}
 }
 if(!put('equipment-store',gate+gateWidth+7,2,land+1,'pack4:057'))throw Error(id+' missing supply cache');
 const nodes=[{id:'south',x:gate,y:2,z:d-1},{id:'north',x:gate,y:2,z:0},{id:'base-turn',x:gate,y:2,z:start-1},{id:'base',x:run,y:2,z:start-1},...Array.from({length:steps},(_,i)=>({id:'step-'+i,x:run,y:2+i,z:start+i})),{id:'landing',x:run,y:Y,z:land},{id:'upper-turn',x:gate,y:Y,z:land},{id:'upper-lookout',x:gate,y:Y,z:d-3},{id:'wing-lookout',x:p.lookoutX,y:Y,z:d-3},{id:'front-turn',x:gate,y:Y,z:2},{id:'front-lookout',x:p.frontX,y:Y,z:2},...(p.midX===undefined?[]:[{id:'mid-lookout',x:p.midX,y:Y,z:land}]),...(p.midOtherX===undefined?[]:[{id:'opposite-mid-lookout',x:p.midOtherX,y:Y,z:land}]),{id:'guard-turn',x:gate,y:2,z:land+1},{id:'guard',x:gate+gateWidth,y:2,z:land+1},...p.rooms.flatMap(r=>[{id:r.id+'-turn',x:gate,y:2,z:r.z},{id:r.id,x:r.x,y:2,z:r.z}]),...(gallery?[{id:'signal-turn',x:gate,y:Y,z:gallery.z},{id:'signal-gallery',x:gallery.x,y:Y,z:gallery.z}]:[]),{id:'command-gallery-turn',x:gate,y:Y,z:commandGallery.z},{id:'command-gallery',x:commandGallery.x,y:Y,z:commandGallery.z}].map(n=>({...n,width:2,headroom:3}));
 const edges=[['south','north','level'],['south','base-turn','level'],['base-turn','base','level'],['base','step-0','level'],...Array.from({length:steps-1},(_,i)=>['step-'+i,'step-'+(i+1),'stair']),['step-'+(steps-1),'landing','level'],['landing','upper-turn','level'],['upper-turn','upper-lookout','level'],['upper-lookout','wing-lookout','level'],['upper-turn','front-turn','level'],['front-turn','front-lookout','level'],...(p.midX===undefined?[]:[['upper-turn','mid-lookout','level']]),...(p.midOtherX===undefined?[]:[['upper-turn','opposite-mid-lookout','level']]),['south','guard-turn','level'],['guard-turn','guard','level'],...p.rooms.flatMap(r=>[['south',r.id+'-turn','level'],[r.id+'-turn',r.id,'level']]),...(gallery?[['upper-turn','signal-turn','level'],['signal-turn','signal-gallery','level']]:[]),['upper-turn','command-gallery-turn','level'],['command-gallery-turn','command-gallery','level']].map(([from,to,kind])=>({from,to,kind}));
 const bp={id,type:'gatehouse',biome:p.biome,size:'medium',variant:p.variant,status:'theoretical',activated:false,envelope:B(0,0,0,w,H,d),modules:[...modules].map(([role,cells])=>({id:role+'-01',role,cells})),clearances:route,openings:[{id:'south-gate',facing:'south',x:gate,y:2,z:d-1,width:gateWidth,height:4},{id:'north-gate',facing:'north',x:gate,y:2,z:0,width:gateWidth,height:4}],spaces:[{id:'through-gateway',kind:'gateway',bounds:route[0],accessNode:'south'},{id:'guard-room',kind:'guard-access',bounds:route[steps+9],accessNode:'guard'},{id:'upper-walkway',kind:'battlement',bounds:route[steps+3],accessNode:'upper-lookout'},{id:'forward-sentry-deck',kind:'battlement',bounds:route[steps+6],accessNode:'front-lookout'},...(p.midX===undefined?[]:[{id:'middle-sentry-deck',kind:'battlement',bounds:route[steps+7],accessNode:'mid-lookout'}]),...(p.midOtherX===undefined?[]:[{id:'opposite-sentry-deck',kind:'battlement',bounds:route[steps+8],accessNode:'opposite-mid-lookout'}]),...p.rooms.map((r,i)=>({id:r.id,kind:r.kind,bounds:roomBounds[i],accessNode:r.id})),...(gallery?[{id:'signal-gallery',kind:'covered-signal-gallery',bounds:gallery,accessNode:'signal-gallery'}]:[]),{id:'command-gallery',kind:'covered-command-gallery',bounds:commandGallery,accessNode:'command-gallery'}],navigation:{entry:'south',nodes,edges},features:[{name:'through gateway',position:[gate,2,0],assetRef:p.floor},{name:'stair access',position:[run,2,start],assetRef:'pack1:008'},{name:'supply cache',position:[gate+gateWidth+7,2,land+1],assetRef:'pack4:057'},{name:'future movable gate',position:[gate,2,d-1],assetRef:null,unresolvedDependency:'Gate actuator and guard staffing are not implemented'}],architecture:{kind:p.title,physicalGateway:true,stairSteps:steps,roofStyle:p.roof,creatorApproved:false,worldPlaced:false,perCellYawResolved:false},dependencies:['pack1:008','pack4:057','actual stair and gate collision qualification pending'],implementation:'THEORETICAL_MASTER_GATEHOUSE_SOURCE_ONLY'};
 validateBlueprint(bp,ASSET_CATALOG);return bp;
}
export function getMasterSession41Gatehouses(){return MASTER_GATEHOUSE_PLANS.map(build);}
