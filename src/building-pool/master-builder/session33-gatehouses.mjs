// Master S33: three regional small variant3 gatehouses, connected triple sentry decks.
// Static construction only. No gate actuator, world placement or game registration.
import {assertSlot} from '../roadmap-3b/roster.mjs';
import {ASSET_CATALOG} from '../roadmap-3b/assets.mjs';
import {validateBlueprint} from '../roadmap-3b/contract.mjs';
export const MASTER_GATEHOUSE_PLANS=Object.freeze([
  {
    "biome": "desert",
    "variant": 3,
    "title": "Amberdune Crescent Bastion Gatehouse",
    "w": 81,
    "d": 35,
    "gate": 39,
    "gateWidth": 6,
    "run": 25,
    "start": 5,
    "steps": 10,
    "mask": [
      [
        22,
        59,
        0,
        34
      ],
      [
        0,
        26,
        0,
        9
      ],
      [
        55,
        80,
        23,
        34
      ],
      [
        55,
        77,
        13,
        20
      ],
      [
        12,
        24,
        23,
        32
      ]
    ],
    "wall": "pack5:080",
    "floor": "pack1:007",
    "roof": "pack3:025",
    "trim": "pack1:010",
    "crest": 3,
    "lookoutX": 73,
    "frontX": 7,
    "midX": 70
  },
  {
    "biome": "snow",
    "variant": 3,
    "title": "Icehaven Longshield Gatehouse",
    "w": 54,
    "d": 67,
    "gate": 17,
    "gateWidth": 6,
    "run": 10,
    "start": 14,
    "steps": 14,
    "mask": [
      [
        8,
        38,
        0,
        66
      ],
      [
        0,
        12,
        0,
        16
      ],
      [
        35,
        53,
        48,
        66
      ],
      [
        35,
        52,
        24,
        36
      ],
      [
        0,
        11,
        38,
        55
      ]
    ],
    "wall": "biome130:094",
    "floor": "pack1:007",
    "roof": "pack3:025",
    "trim": "pack1:010",
    "crest": 4,
    "lookoutX": 46,
    "frontX": 3,
    "midX": 47
  },
  {
    "biome": "enchanted-forest",
    "variant": 3,
    "title": "Glimmerbough Lantern-Court Gatehouse",
    "w": 77,
    "d": 51,
    "gate": 43,
    "gateWidth": 5,
    "run": 32,
    "start": 10,
    "steps": 12,
    "mask": [
      [
        28,
        57,
        0,
        50
      ],
      [
        51,
        76,
        0,
        11
      ],
      [
        0,
        33,
        37,
        50
      ],
      [
        13,
        31,
        19,
        29
      ],
      [
        53,
        69,
        30,
        42
      ]
    ],
    "wall": "biome130:096",
    "floor": "pack2:013",
    "roof": "pack3:023",
    "trim": "pack2:015",
    "crest": 3,
    "lookoutX": 8,
    "frontX": 69,
    "midX": 18
  }
]);
const B=(x,y,z,width,height,depth)=>({x,y,z,width,height,depth});
const K=(x,y,z)=>[x,y,z].join(','),G=(x,z)=>[x,z].join(',');
function build(p){
 const {w,d,gate,gateWidth,run,start,steps}=p,H=steps+12,land=start+steps,Y=steps+1;
 const id=assertSlot('gatehouse',p.biome,'small',p.variant),foot=new Set(),occupied=new Map(),modules=new Map();
 for(const [a,b,c,e] of p.mask)for(let x=a;x<=b;x++)for(let z=c;z<=e;z++)foot.add(G(x,z));
 const stair=(x,z)=>x>=run&&x<run+2&&z>=start&&z<land;
 const route=[B(gate,2,0,gateWidth,4,d),B(run,2,start-1,gate+gateWidth-run,3,1),
  ...Array.from({length:steps},(_,i)=>B(run,2+i,start+i,2,3,1)),
  B(run,Y,land,gate+gateWidth-run,3,2),B(gate,Y,land,gateWidth,3,d-land-2),B(Math.min(gate,p.lookoutX),Y,d-3,Math.abs(gate-p.lookoutX)+2,3,2),
  B(gate,Y,2,gateWidth,3,land-2),B(Math.min(gate,p.frontX),Y,2,Math.abs(gate-p.frontX)+2,3,2),
  ...(p.midX===undefined?[]:[B(Math.min(gate,p.midX),Y,land,Math.abs(gate-p.midX)+2,3,2)]),
  B(gate+gateWidth,2,land+1,6,3,3),B(gate,2,land+1,gateWidth+6,3,1)];
 const reserved=(x,y,z)=>route.some(c=>x>=c.x&&x<c.x+c.width&&y>=c.y&&y<c.y+c.height&&z>=c.z&&z<c.z+c.depth);
 function put(role,x,y,z,ref){if(!ASSET_CATALOG[ref]||x<0||x>=w||z<0||z>=d||y<0||y>=H)throw Error(id+' invalid cell '+K(x,y,z));if(!foot.has(G(x,z))||reserved(x,y,z)||occupied.has(K(x,y,z)))return false;occupied.set(K(x,y,z),role);if(!modules.has(role))modules.set(role,[]);modules.get(role).push([x,y,z,ref]);return true;}
 for(const f of foot){const[x,z]=f.split(',').map(Number);put('foundation',x,0,z,'builtin:stone');if(!stair(x,z))put('floor',x,1,z,p.floor);}
 for(let i=0;i<steps;i++)for(let x=run;x<run+2;x++){for(let y=1;y<1+i;y++)put('stair-support',x,y,start+i,p.wall);if(!put('stair',x,1+i,start+i,'pack1:008'))throw Error('stair missing');}
 for(const f of foot){const[x,z]=f.split(',').map(Number),edge=[[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>!foot.has(G(x+a,z+b)));
  if(edge||x===gate-1||x===gate+gateWidth)for(let y=2;y<steps;y++)put('wall',x,y,z,p.wall);
  if(!stair(x,z))put('roof',x,steps,z,p.floor);
  if(edge){for(let y=Y;y<Y+2;y++)if((x+z)%3!==0||y===Y)put('battlement',x,y,z,'pack3:070');}
 }
 // Actual corner watch shelters with solid connected roof masses, distinct wing locations.
 for(const [a,b,c,e] of [p.mask[1],p.mask[2],...(p.midX===undefined?[]:[p.mask[3]])]){const x0=a+1,x1=a+5,z0=c+1,z1=c+5;
  for(const x of [x0,x1])for(const z of [z0,z1])for(let y=Y;y<Y+4;y++)put('upper-support',x,y,z,p.trim);
  for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++){const rise=Math.min(p.crest,Math.min(x-x0,x1-x));for(let y=Y+4;y<=Y+4+rise;y++)put('watch-shelter',x,y,z,p.roof);}
 }
 if(!put('equipment-store',gate+gateWidth+7,2,land+1,'pack4:057'))throw Error(id+' missing supply cache');
 const nodes=[{id:'south',x:gate,y:2,z:d-1},{id:'north',x:gate,y:2,z:0},{id:'base-turn',x:gate,y:2,z:start-1},{id:'base',x:run,y:2,z:start-1},...Array.from({length:steps},(_,i)=>({id:'step-'+i,x:run,y:2+i,z:start+i})),{id:'landing',x:run,y:Y,z:land},{id:'upper-turn',x:gate,y:Y,z:land},{id:'upper-lookout',x:gate,y:Y,z:d-3},{id:'wing-lookout',x:p.lookoutX,y:Y,z:d-3},{id:'front-turn',x:gate,y:Y,z:2},{id:'front-lookout',x:p.frontX,y:Y,z:2},...(p.midX===undefined?[]:[{id:'mid-lookout',x:p.midX,y:Y,z:land}]),{id:'guard-turn',x:gate,y:2,z:land+1},{id:'guard',x:gate+gateWidth,y:2,z:land+1}].map(n=>({...n,width:2,headroom:3}));
 const edges=[['south','north','level'],['south','base-turn','level'],['base-turn','base','level'],['base','step-0','level'],...Array.from({length:steps-1},(_,i)=>['step-'+i,'step-'+(i+1),'stair']),['step-'+(steps-1),'landing','level'],['landing','upper-turn','level'],['upper-turn','upper-lookout','level'],['upper-lookout','wing-lookout','level'],['upper-turn','front-turn','level'],['front-turn','front-lookout','level'],...(p.midX===undefined?[]:[['upper-turn','mid-lookout','level']]),['south','guard-turn','level'],['guard-turn','guard','level']].map(([from,to,kind])=>({from,to,kind}));
 const bp={id,type:'gatehouse',biome:p.biome,size:'small',variant:p.variant,status:'theoretical',activated:false,envelope:B(0,0,0,w,H,d),modules:[...modules].map(([role,cells])=>({id:role+'-01',role,cells})),clearances:route,openings:[{id:'south-gate',facing:'south',x:gate,y:2,z:d-1,width:gateWidth,height:4},{id:'north-gate',facing:'north',x:gate,y:2,z:0,width:gateWidth,height:4}],spaces:[{id:'through-gateway',kind:'gateway',bounds:route[0],accessNode:'south'},{id:'guard-room',kind:'guard-access',bounds:route.at(-2),accessNode:'guard'},{id:'upper-walkway',kind:'battlement',bounds:route[steps+3],accessNode:'upper-lookout'},{id:'forward-sentry-deck',kind:'battlement',bounds:route[steps+6],accessNode:'front-lookout'},...(p.midX===undefined?[]:[{id:'middle-sentry-deck',kind:'battlement',bounds:route[steps+7],accessNode:'mid-lookout'}])],navigation:{entry:'south',nodes,edges},features:[{name:'through gateway',position:[gate,2,0],assetRef:p.floor},{name:'stair access',position:[run,2,start],assetRef:'pack1:008'},{name:'supply cache',position:[gate+gateWidth+7,2,land+1],assetRef:'pack4:057'},{name:'future movable gate',position:[gate,2,d-1],assetRef:null,unresolvedDependency:'Gate actuator and guard staffing are not implemented'}],architecture:{kind:p.title,physicalGateway:true,stairSteps:steps,roofStyle:p.roof,creatorApproved:false,worldPlaced:false,perCellYawResolved:false},dependencies:['pack1:008','pack4:057','actual stair and gate collision qualification pending'],implementation:'THEORETICAL_MASTER_GATEHOUSE_SOURCE_ONLY'};
 validateBlueprint(bp,ASSET_CATALOG);return bp;
}
export function getMasterSession33Gatehouses(){return MASTER_GATEHOUSE_PLANS.map(build);}
