// Master S43: regional large variant1 twin-ascent gatehouses.
// Static construction only. No gate actuator, world placement or game registration.
import {assertSlot} from '../roadmap-3b/roster.mjs';
import {ASSET_CATALOG} from '../roadmap-3b/assets.mjs';
import {validateBlueprint} from '../roadmap-3b/contract.mjs';
export const MASTER_GATEHOUSE_PLANS=Object.freeze([
  {
    "biome": "desert",
    "variant": 1,
    "size": "large",
    "title": "Sunglass Twin-Ascent Caravan Citadel",
    "w": 163,
    "d": 221,
    "gate": 76,
    "gateWidth": 12,
    "run": 46,
    "start": 38,
    "steps": 34,
    "secondRun": 99,
    "secondStart": 134,
    "mask": [
      [
        31,
        124,
        0,
        220
      ],
      [
        0,
        39,
        0,
        40
      ],
      [
        119,
        162,
        179,
        220
      ],
      [
        119,
        158,
        58,
        83
      ],
      [
        0,
        39,
        59,
        96
      ],
      [
        4,
        40,
        143,
        185
      ],
      [
        119,
        152,
        12,
        37
      ]
    ],
    "wall": "pack5:080",
    "floor": "pack1:007",
    "roof": "pack3:025",
    "trim": "pack1:010",
    "crest": 4,
    "lookoutX": 154,
    "frontX": 8,
    "midX": 150,
    "midOtherX": 8,
    "rooms": [
      {
        "id": "inspection",
        "kind": "caravan-inspection",
        "x": 91,
        "z": 17,
        "w": 29,
        "d": 15
      },
      {
        "id": "armory",
        "kind": "equipment-store",
        "x": 91,
        "z": 191,
        "w": 29,
        "d": 15
      },
      {
        "id": "muster",
        "kind": "guard-muster",
        "x": 8,
        "z": 82,
        "w": 27,
        "d": 10
      },
      {
        "id": "command",
        "kind": "command-room",
        "x": 9,
        "z": 153,
        "w": 27,
        "d": 16
      },
      {
        "id": "dispatch",
        "kind": "dispatch-room",
        "x": 101,
        "z": 108,
        "w": 19,
        "d": 13
      },
      {
        "id": "reserve",
        "kind": "reserve-guard-room",
        "x": 8,
        "z": 15,
        "w": 26,
        "d": 14
      },
      {
        "id": "logistics",
        "kind": "logistics-hall",
        "x": 40,
        "z": 192,
        "w": 29,
        "d": 17
      }
    ],
    "gallery": {
      "x": 101,
      "z": 108,
      "w": 20,
      "d": 13
    },
    "commandGallery": {
      "x": 9,
      "z": 153,
      "w": 27,
      "d": 16
    }
  },
  {
    "biome": "snow",
    "variant": 1,
    "size": "large",
    "title": "Wintercrown Twin-Ascent Shelterhold",
    "w": 257,
    "d": 139,
    "gate": 117,
    "gateWidth": 12,
    "run": 85,
    "start": 20,
    "steps": 31,
    "secondRun": 148,
    "secondStart": 82,
    "mask": [
      [
        55,
        192,
        0,
        138
      ],
      [
        186,
        256,
        0,
        28
      ],
      [
        0,
        64,
        109,
        138
      ],
      [
        187,
        246,
        39,
        65
      ],
      [
        4,
        64,
        38,
        70
      ],
      [
        8,
        65,
        78,
        105
      ],
      [
        185,
        229,
        87,
        119
      ]
    ],
    "wall": "biome130:094",
    "floor": "pack1:007",
    "roof": "pack3:025",
    "trim": "pack1:010",
    "crest": 4,
    "lookoutX": 8,
    "frontX": 246,
    "midX": 236,
    "midOtherX": 12,
    "rooms": [
      {
        "id": "inspection",
        "kind": "sheltered-inspection",
        "x": 132,
        "z": 9,
        "w": 48,
        "d": 14
      },
      {
        "id": "armory",
        "kind": "equipment-store",
        "x": 136,
        "z": 119,
        "w": 48,
        "d": 13
      },
      {
        "id": "muster",
        "kind": "guard-muster",
        "x": 15,
        "z": 59,
        "w": 39,
        "d": 10
      },
      {
        "id": "command",
        "kind": "command-room",
        "x": 15,
        "z": 89,
        "w": 39,
        "d": 13
      },
      {
        "id": "dispatch",
        "kind": "dispatch-room",
        "x": 155,
        "z": 67,
        "w": 29,
        "d": 10
      },
      {
        "id": "reserve",
        "kind": "reserve-guard-room",
        "x": 199,
        "z": 11,
        "w": 41,
        "d": 12
      },
      {
        "id": "logistics",
        "kind": "logistics-hall",
        "x": 65,
        "z": 118,
        "w": 42,
        "d": 14
      }
    ],
    "gallery": {
      "x": 155,
      "z": 67,
      "w": 29,
      "d": 10
    },
    "commandGallery": {
      "x": 15,
      "z": 89,
      "w": 39,
      "d": 13
    }
  },
  {
    "biome": "enchanted-forest",
    "variant": 1,
    "size": "large",
    "title": "Elderbough Twin-Ascent Canopy Gatehouse",
    "w": 241,
    "d": 161,
    "gate": 126,
    "gateWidth": 11,
    "run": 88,
    "start": 25,
    "steps": 32,
    "secondRun": 152,
    "secondStart": 101,
    "mask": [
      [
        61,
        179,
        0,
        160
      ],
      [
        0,
        70,
        0,
        33
      ],
      [
        173,
        240,
        129,
        160
      ],
      [
        174,
        230,
        44,
        70
      ],
      [
        6,
        70,
        45,
        80
      ],
      [
        10,
        70,
        91,
        126
      ],
      [
        174,
        215,
        15,
        37
      ]
    ],
    "wall": "biome130:096",
    "floor": "pack2:013",
    "roof": "pack3:023",
    "trim": "pack2:015",
    "crest": 4,
    "lookoutX": 230,
    "frontX": 10,
    "midX": 220,
    "midOtherX": 14,
    "rooms": [
      {
        "id": "inspection",
        "kind": "lantern-inspection",
        "x": 142,
        "z": 12,
        "w": 31,
        "d": 15
      },
      {
        "id": "armory",
        "kind": "equipment-store",
        "x": 143,
        "z": 140,
        "w": 30,
        "d": 14
      },
      {
        "id": "muster",
        "kind": "guard-muster",
        "x": 15,
        "z": 67,
        "w": 44,
        "d": 11
      },
      {
        "id": "command",
        "kind": "command-room",
        "x": 18,
        "z": 102,
        "w": 43,
        "d": 15
      },
      {
        "id": "dispatch",
        "kind": "dispatch-room",
        "x": 151,
        "z": 82,
        "w": 22,
        "d": 13
      },
      {
        "id": "reserve",
        "kind": "reserve-guard-room",
        "x": 15,
        "z": 13,
        "w": 42,
        "d": 14
      },
      {
        "id": "logistics",
        "kind": "logistics-hall",
        "x": 71,
        "z": 140,
        "w": 43,
        "d": 14
      }
    ],
    "gallery": {
      "x": 152,
      "z": 82,
      "w": 23,
      "d": 13
    },
    "commandGallery": {
      "x": 18,
      "z": 102,
      "w": 43,
      "d": 15
    }
  }
]);
const B=(x,y,z,width,height,depth)=>({x,y,z,width,height,depth});
const K=(x,y,z)=>[x,y,z].join(','),G=(x,z)=>[x,z].join(',');
function build(p){
 const {w,d,gate,gateWidth,run,start,steps}=p,H=steps+12,land=start+steps,Y=steps+1;
 const id=assertSlot('gatehouse',p.biome,p.size,p.variant),foot=new Set(),occupied=new Map(),modules=new Map();
 for(const [a,b,c,e] of p.mask)for(let x=a;x<=b;x++)for(let z=c;z<=e;z++)foot.add(G(x,z));
 const stair=(x,z)=>(x>=run&&x<run+2&&z>=start&&z<land)||(p.secondRun!==undefined&&x>=p.secondRun&&x<p.secondRun+2&&z>=p.secondStart&&z<p.secondStart+steps);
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
 const secondLand=p.secondStart+steps;
 if(p.secondRun!==undefined){route.push(B(gate,2,p.secondStart-1,p.secondRun-gate+2,3,1),...Array.from({length:steps},(_,i)=>B(p.secondRun,2+i,p.secondStart+i,2,3,1)),B(gate,Y,secondLand,p.secondRun-gate+2,3,1));}
 const reserved=(x,y,z)=>route.some(c=>x>=c.x&&x<c.x+c.width&&y>=c.y&&y<c.y+c.height&&z>=c.z&&z<c.z+c.depth);
 function put(role,x,y,z,ref){if(!ASSET_CATALOG[ref]||x<0||x>=w||z<0||z>=d||y<0||y>=H)throw Error(id+' invalid cell '+K(x,y,z));if(!foot.has(G(x,z))||reserved(x,y,z)||occupied.has(K(x,y,z)))return false;occupied.set(K(x,y,z),role);if(!modules.has(role))modules.set(role,[]);modules.get(role).push([x,y,z,ref]);return true;}
 for(const f of foot){const[x,z]=f.split(',').map(Number);put('foundation',x,0,z,'builtin:stone');if(!stair(x,z))put('floor',x,1,z,p.floor);}
 for(let i=0;i<steps;i++)for(let x=run;x<run+2;x++){for(let y=1;y<1+i;y++)put('stair-support',x,y,start+i,p.wall);if(!put('stair',x,1+i,start+i,'pack1:008'))throw Error('stair missing');}
 if(p.secondRun!==undefined)for(let i=0;i<steps;i++)for(let x=p.secondRun;x<p.secondRun+2;x++){for(let y=1;y<1+i;y++)put('second-stair-support',x,y,p.secondStart+i,p.wall);if(!put('second-stair',x,1+i,p.secondStart+i,'pack1:008'))throw Error('second stair missing');}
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
 const nodes=[{id:'south',x:gate,y:2,z:d-1},{id:'north',x:gate,y:2,z:0},{id:'base-turn',x:gate,y:2,z:start-1},{id:'base',x:run,y:2,z:start-1},...Array.from({length:steps},(_,i)=>({id:'step-'+i,x:run,y:2+i,z:start+i})),{id:'landing',x:run,y:Y,z:land},{id:'upper-turn',x:gate,y:Y,z:land},{id:'upper-lookout',x:gate,y:Y,z:d-3},{id:'wing-lookout',x:p.lookoutX,y:Y,z:d-3},{id:'front-turn',x:gate,y:Y,z:2},{id:'front-lookout',x:p.frontX,y:Y,z:2},...(p.midX===undefined?[]:[{id:'mid-lookout',x:p.midX,y:Y,z:land}]),...(p.midOtherX===undefined?[]:[{id:'opposite-mid-lookout',x:p.midOtherX,y:Y,z:land}]),{id:'guard-turn',x:gate,y:2,z:land+1},{id:'guard',x:gate+gateWidth,y:2,z:land+1},...p.rooms.flatMap(r=>[{id:r.id+'-turn',x:gate,y:2,z:r.z},{id:r.id,x:r.x,y:2,z:r.z}]),...(gallery?[{id:'signal-turn',x:gate,y:Y,z:gallery.z},{id:'signal-gallery',x:gallery.x,y:Y,z:gallery.z}]:[]),{id:'command-gallery-turn',x:gate,y:Y,z:commandGallery.z},{id:'command-gallery',x:commandGallery.x,y:Y,z:commandGallery.z},...(p.secondRun===undefined?[]:[{id:'second-base-turn',x:gate,y:2,z:p.secondStart-1},{id:'second-base',x:p.secondRun,y:2,z:p.secondStart-1},...Array.from({length:steps},(_,i)=>({id:'second-step-'+i,x:p.secondRun,y:2+i,z:p.secondStart+i})),{id:'second-landing',x:p.secondRun,y:Y,z:secondLand},{id:'second-upper-turn',x:gate,y:Y,z:secondLand}])].map(n=>({...n,width:2,headroom:3}));
 const edges=[['south','north','level'],['south','base-turn','level'],['base-turn','base','level'],['base','step-0','level'],...Array.from({length:steps-1},(_,i)=>['step-'+i,'step-'+(i+1),'stair']),['step-'+(steps-1),'landing','level'],['landing','upper-turn','level'],['upper-turn','upper-lookout','level'],['upper-lookout','wing-lookout','level'],['upper-turn','front-turn','level'],['front-turn','front-lookout','level'],...(p.midX===undefined?[]:[['upper-turn','mid-lookout','level']]),...(p.midOtherX===undefined?[]:[['upper-turn','opposite-mid-lookout','level']]),['south','guard-turn','level'],['guard-turn','guard','level'],...p.rooms.flatMap(r=>[['south',r.id+'-turn','level'],[r.id+'-turn',r.id,'level']]),...(gallery?[['upper-turn','signal-turn','level'],['signal-turn','signal-gallery','level']]:[]),['upper-turn','command-gallery-turn','level'],['command-gallery-turn','command-gallery','level'],...(p.secondRun===undefined?[]:[['south','second-base-turn','level'],['second-base-turn','second-base','level'],['second-base','second-step-0','level'],...Array.from({length:steps-1},(_,i)=>['second-step-'+i,'second-step-'+(i+1),'stair']),['second-step-'+(steps-1),'second-landing','level'],['second-landing','second-upper-turn','level'],['second-upper-turn','upper-turn','level']])].map(([from,to,kind])=>({from,to,kind}));
 const bp={id,type:'gatehouse',biome:p.biome,size:p.size,variant:p.variant,status:'theoretical',activated:false,envelope:B(0,0,0,w,H,d),modules:[...modules].map(([role,cells])=>({id:role+'-01',role,cells})),clearances:route,openings:[{id:'south-gate',facing:'south',x:gate,y:2,z:d-1,width:gateWidth,height:4},{id:'north-gate',facing:'north',x:gate,y:2,z:0,width:gateWidth,height:4}],spaces:[{id:'through-gateway',kind:'gateway',bounds:route[0],accessNode:'south'},{id:'guard-room',kind:'guard-access',bounds:route[steps+9],accessNode:'guard'},{id:'upper-walkway',kind:'battlement',bounds:route[steps+3],accessNode:'upper-lookout'},{id:'forward-sentry-deck',kind:'battlement',bounds:route[steps+6],accessNode:'front-lookout'},...(p.midX===undefined?[]:[{id:'middle-sentry-deck',kind:'battlement',bounds:route[steps+7],accessNode:'mid-lookout'}]),...(p.midOtherX===undefined?[]:[{id:'opposite-sentry-deck',kind:'battlement',bounds:route[steps+8],accessNode:'opposite-mid-lookout'}]),...p.rooms.map((r,i)=>({id:r.id,kind:r.kind,bounds:roomBounds[i],accessNode:r.id})),...(gallery?[{id:'signal-gallery',kind:'covered-signal-gallery',bounds:gallery,accessNode:'signal-gallery'}]:[]),{id:'command-gallery',kind:'covered-command-gallery',bounds:commandGallery,accessNode:'command-gallery'},...(p.secondRun===undefined?[]:[{id:'secondary-ascent-landing',kind:'secondary-ascent',bounds:route.at(-1),accessNode:'second-landing'}])],navigation:{entry:'south',nodes,edges},features:[{name:'through gateway',position:[gate,2,0],assetRef:p.floor},{name:'stair access',position:[run,2,start],assetRef:'pack1:008'},{name:'supply cache',position:[gate+gateWidth+7,2,land+1],assetRef:'pack4:057'},{name:'future movable gate',position:[gate,2,d-1],assetRef:null,unresolvedDependency:'Gate actuator and guard staffing are not implemented'}],architecture:{kind:p.title,physicalGateway:true,stairSteps:steps,roofStyle:p.roof,creatorApproved:false,worldPlaced:false,perCellYawResolved:false},dependencies:['pack1:008','pack4:057','actual stair and gate collision qualification pending'],implementation:'THEORETICAL_MASTER_GATEHOUSE_SOURCE_ONLY'};
 validateBlueprint(bp,ASSET_CATALOG);return bp;
}
export function getMasterSession43Gatehouses(){return MASTER_GATEHOUSE_PLANS.map(build);}
