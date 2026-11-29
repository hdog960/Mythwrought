// Master S38: three regional medium variant2 command-wing gatehouses.
// Static construction only. No gate actuator, world placement or game registration.
import {assertSlot} from '../roadmap-3b/roster.mjs';
import {ASSET_CATALOG} from '../roadmap-3b/assets.mjs';
import {validateBlueprint} from '../roadmap-3b/contract.mjs';
export const MASTER_GATEHOUSE_PLANS=Object.freeze([
  {
    "biome": "desert",
    "variant": 2,
    "title": "Dunecrown Sun-Court Command Bastion",
    "w": 139,
    "d": 83,
    "gate": 72,
    "gateWidth": 9,
    "run": 52,
    "start": 15,
    "steps": 19,
    "mask": [
      [
        39,
        110,
        0,
        82
      ],
      [
        0,
        44,
        0,
        18
      ],
      [
        106,
        138,
        62,
        82
      ],
      [
        106,
        134,
        26,
        45
      ],
      [
        5,
        44,
        26,
        46
      ],
      [
        10,
        45,
        58,
        78
      ]
    ],
    "wall": "pack5:080",
    "floor": "pack1:007",
    "roof": "pack3:025",
    "trim": "pack1:010",
    "crest": 4,
    "lookoutX": 130,
    "frontX": 8,
    "midX": 128,
    "midOtherX": 12,
    "rooms": [
      {
        "id": "inspection",
        "kind": "caravan-inspection",
        "x": 85,
        "z": 8,
        "w": 20,
        "d": 10
      },
      {
        "id": "armory",
        "kind": "equipment-store",
        "x": 85,
        "z": 65,
        "w": 21,
        "d": 12
      },
      {
        "id": "muster",
        "kind": "guard-muster",
        "x": 12,
        "z": 37,
        "w": 25,
        "d": 9
      },
      {
        "id": "command",
        "kind": "command-room",
        "x": 16,
        "z": 65,
        "w": 21,
        "d": 10
      }
    ]
  },
  {
    "biome": "snow",
    "variant": 2,
    "title": "Frostspire Longcourt Command Citadel",
    "w": 97,
    "d": 125,
    "gate": 39,
    "gateWidth": 8,
    "run": 22,
    "start": 24,
    "steps": 22,
    "mask": [
      [
        16,
        72,
        0,
        124
      ],
      [
        0,
        23,
        0,
        26
      ],
      [
        68,
        96,
        98,
        124
      ],
      [
        68,
        94,
        35,
        64
      ],
      [
        0,
        23,
        37,
        65
      ],
      [
        0,
        24,
        81,
        106
      ]
    ],
    "wall": "biome130:094",
    "floor": "pack1:007",
    "roof": "pack3:025",
    "trim": "pack1:010",
    "crest": 4,
    "lookoutX": 87,
    "frontX": 6,
    "midX": 88,
    "midOtherX": 5,
    "rooms": [
      {
        "id": "inspection",
        "kind": "sheltered-inspection",
        "x": 51,
        "z": 11,
        "w": 17,
        "d": 13
      },
      {
        "id": "armory",
        "kind": "equipment-store",
        "x": 51,
        "z": 108,
        "w": 19,
        "d": 11
      },
      {
        "id": "muster",
        "kind": "guard-muster",
        "x": 4,
        "z": 52,
        "w": 15,
        "d": 10
      },
      {
        "id": "command",
        "kind": "command-room",
        "x": 5,
        "z": 90,
        "w": 15,
        "d": 12
      }
    ]
  },
  {
    "biome": "enchanted-forest",
    "variant": 2,
    "title": "Gloamwillow Moonbridge Command Gatehouse",
    "w": 151,
    "d": 79,
    "gate": 68,
    "gateWidth": 7,
    "run": 46,
    "start": 12,
    "steps": 18,
    "mask": [
      [
        34,
        109,
        0,
        78
      ],
      [
        104,
        150,
        0,
        17
      ],
      [
        0,
        39,
        59,
        78
      ],
      [
        105,
        144,
        20,
        42
      ],
      [
        4,
        39,
        22,
        43
      ],
      [
        0,
        40,
        47,
        58
      ]
    ],
    "wall": "biome130:096",
    "floor": "pack2:013",
    "roof": "pack3:023",
    "trim": "pack2:015",
    "crest": 3,
    "lookoutX": 8,
    "frontX": 140,
    "midX": 135,
    "midOtherX": 11,
    "rooms": [
      {
        "id": "inspection",
        "kind": "lantern-inspection",
        "x": 79,
        "z": 6,
        "w": 24,
        "d": 10
      },
      {
        "id": "armory",
        "kind": "equipment-store",
        "x": 79,
        "z": 63,
        "w": 26,
        "d": 10
      },
      {
        "id": "muster",
        "kind": "guard-muster",
        "x": 12,
        "z": 32,
        "w": 22,
        "d": 9
      },
      {
        "id": "command",
        "kind": "command-room",
        "x": 8,
        "z": 50,
        "w": 24,
        "d": 8
      }
    ]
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
 // Actual corner watch shelters with solid connected roof masses, distinct wing locations.
 for(const [a,b,c,e] of [p.mask[1],p.mask[2],...(p.midX===undefined?[]:[p.mask[3]]),...(p.midOtherX===undefined?[]:[p.mask[4]])]){const x0=a+1,x1=a+5,z0=c+1,z1=c+5;
  for(const x of [x0,x1])for(const z of [z0,z1])for(let y=Y;y<Y+4;y++)put('upper-support',x,y,z,p.trim);
  for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++){const rise=Math.min(p.crest,Math.min(x-x0,x1-x));for(let y=Y+4;y<=Y+4+rise;y++)put('watch-shelter',x,y,z,p.roof);}
 }
 if(!put('equipment-store',gate+gateWidth+7,2,land+1,'pack4:057'))throw Error(id+' missing supply cache');
 const nodes=[{id:'south',x:gate,y:2,z:d-1},{id:'north',x:gate,y:2,z:0},{id:'base-turn',x:gate,y:2,z:start-1},{id:'base',x:run,y:2,z:start-1},...Array.from({length:steps},(_,i)=>({id:'step-'+i,x:run,y:2+i,z:start+i})),{id:'landing',x:run,y:Y,z:land},{id:'upper-turn',x:gate,y:Y,z:land},{id:'upper-lookout',x:gate,y:Y,z:d-3},{id:'wing-lookout',x:p.lookoutX,y:Y,z:d-3},{id:'front-turn',x:gate,y:Y,z:2},{id:'front-lookout',x:p.frontX,y:Y,z:2},...(p.midX===undefined?[]:[{id:'mid-lookout',x:p.midX,y:Y,z:land}]),...(p.midOtherX===undefined?[]:[{id:'opposite-mid-lookout',x:p.midOtherX,y:Y,z:land}]),{id:'guard-turn',x:gate,y:2,z:land+1},{id:'guard',x:gate+gateWidth,y:2,z:land+1},...p.rooms.flatMap(r=>[{id:r.id+'-turn',x:gate,y:2,z:r.z},{id:r.id,x:r.x,y:2,z:r.z}])].map(n=>({...n,width:2,headroom:3}));
 const edges=[['south','north','level'],['south','base-turn','level'],['base-turn','base','level'],['base','step-0','level'],...Array.from({length:steps-1},(_,i)=>['step-'+i,'step-'+(i+1),'stair']),['step-'+(steps-1),'landing','level'],['landing','upper-turn','level'],['upper-turn','upper-lookout','level'],['upper-lookout','wing-lookout','level'],['upper-turn','front-turn','level'],['front-turn','front-lookout','level'],...(p.midX===undefined?[]:[['upper-turn','mid-lookout','level']]),...(p.midOtherX===undefined?[]:[['upper-turn','opposite-mid-lookout','level']]),['south','guard-turn','level'],['guard-turn','guard','level'],...p.rooms.flatMap(r=>[['south',r.id+'-turn','level'],[r.id+'-turn',r.id,'level']])].map(([from,to,kind])=>({from,to,kind}));
 const bp={id,type:'gatehouse',biome:p.biome,size:'medium',variant:p.variant,status:'theoretical',activated:false,envelope:B(0,0,0,w,H,d),modules:[...modules].map(([role,cells])=>({id:role+'-01',role,cells})),clearances:route,openings:[{id:'south-gate',facing:'south',x:gate,y:2,z:d-1,width:gateWidth,height:4},{id:'north-gate',facing:'north',x:gate,y:2,z:0,width:gateWidth,height:4}],spaces:[{id:'through-gateway',kind:'gateway',bounds:route[0],accessNode:'south'},{id:'guard-room',kind:'guard-access',bounds:route[steps+9],accessNode:'guard'},{id:'upper-walkway',kind:'battlement',bounds:route[steps+3],accessNode:'upper-lookout'},{id:'forward-sentry-deck',kind:'battlement',bounds:route[steps+6],accessNode:'front-lookout'},...(p.midX===undefined?[]:[{id:'middle-sentry-deck',kind:'battlement',bounds:route[steps+7],accessNode:'mid-lookout'}]),...(p.midOtherX===undefined?[]:[{id:'opposite-sentry-deck',kind:'battlement',bounds:route[steps+8],accessNode:'opposite-mid-lookout'}]),...p.rooms.map((r,i)=>({id:r.id,kind:r.kind,bounds:roomBounds[i],accessNode:r.id}))],navigation:{entry:'south',nodes,edges},features:[{name:'through gateway',position:[gate,2,0],assetRef:p.floor},{name:'stair access',position:[run,2,start],assetRef:'pack1:008'},{name:'supply cache',position:[gate+gateWidth+7,2,land+1],assetRef:'pack4:057'},{name:'future movable gate',position:[gate,2,d-1],assetRef:null,unresolvedDependency:'Gate actuator and guard staffing are not implemented'}],architecture:{kind:p.title,physicalGateway:true,stairSteps:steps,roofStyle:p.roof,creatorApproved:false,worldPlaced:false,perCellYawResolved:false},dependencies:['pack1:008','pack4:057','actual stair and gate collision qualification pending'],implementation:'THEORETICAL_MASTER_GATEHOUSE_SOURCE_ONLY'};
 validateBlueprint(bp,ASSET_CATALOG);return bp;
}
export function getMasterSession38Gatehouses(){return MASTER_GATEHOUSE_PLANS.map(build);}
