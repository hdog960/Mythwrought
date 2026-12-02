// Master S55 — snow, enchanted forest and mountain medium provision circuits.
import {assertSlot} from '../roadmap-3b/roster.mjs';
import {ASSET_CATALOG} from '../roadmap-3b/assets.mjs';
import {validateBlueprint} from '../roadmap-3b/contract.mjs';
export const MASTER_CITY_WALL_PLANS=Object.freeze([
  {
    "biome": "snow",
    "size": "medium",
    "variant": 1,
    "title": "Frostmantle Hearth-Provision Circuit",
    "w": 295,
    "d": 205,
    "gate": 52,
    "run": 65,
    "steps": 19,
    "path": [
      [
        2,
        2
      ],
      [
        291,
        2
      ],
      [
        291,
        75
      ],
      [
        248,
        75
      ],
      [
        248,
        118
      ],
      [
        276,
        118
      ],
      [
        276,
        201
      ],
      [
        188,
        201
      ],
      [
        188,
        158
      ],
      [
        147,
        158
      ],
      [
        147,
        201
      ],
      [
        82,
        201
      ],
      [
        82,
        173
      ],
      [
        2,
        173
      ],
      [
        2,
        121
      ],
      [
        56,
        121
      ],
      [
        56,
        54
      ],
      [
        2,
        54
      ],
      [
        2,
        2
      ]
    ],
    "wall": "biome130:094",
    "floor": "pack1:007",
    "roof": "pack3:025",
    "trim": "pack1:010",
    "shelter": 15,
    "secondShelter": 235,
    "crest": 4,
    "inside": [
      140,
      104
    ],
    "logistics": {
      "x": 112,
      "z": 7,
      "w": 31,
      "d": 16
    }
  },
  {
    "biome": "enchanted-forest",
    "size": "medium",
    "variant": 1,
    "title": "Silverbough Grove-Provision Rampart",
    "w": 225,
    "d": 311,
    "gate": 36,
    "run": 48,
    "steps": 17,
    "path": [
      [
        2,
        2
      ],
      [
        221,
        2
      ],
      [
        221,
        42
      ],
      [
        169,
        42
      ],
      [
        169,
        82
      ],
      [
        221,
        82
      ],
      [
        221,
        129
      ],
      [
        181,
        129
      ],
      [
        181,
        203
      ],
      [
        221,
        203
      ],
      [
        221,
        307
      ],
      [
        132,
        307
      ],
      [
        132,
        259
      ],
      [
        79,
        259
      ],
      [
        79,
        286
      ],
      [
        2,
        286
      ],
      [
        2,
        225
      ],
      [
        43,
        225
      ],
      [
        43,
        158
      ],
      [
        2,
        158
      ],
      [
        2,
        112
      ],
      [
        31,
        112
      ],
      [
        31,
        69
      ],
      [
        2,
        69
      ],
      [
        2,
        2
      ]
    ],
    "wall": "biome130:096",
    "floor": "pack1:007",
    "roof": "pack3:023",
    "trim": "pack3:071",
    "shelter": 12,
    "secondShelter": 190,
    "crest": 3,
    "inside": [
      109,
      143
    ],
    "logistics": {
      "x": 90,
      "z": 7,
      "w": 27,
      "d": 19
    }
  },
  {
    "biome": "mountain",
    "size": "medium",
    "variant": 1,
    "title": "Granitepass High-Provision Bastion",
    "w": 325,
    "d": 239,
    "gate": 73,
    "run": 85,
    "steps": 21,
    "path": [
      [
        2,
        2
      ],
      [
        321,
        2
      ],
      [
        321,
        49
      ],
      [
        263,
        49
      ],
      [
        263,
        83
      ],
      [
        302,
        83
      ],
      [
        302,
        136
      ],
      [
        226,
        136
      ],
      [
        226,
        186
      ],
      [
        321,
        186
      ],
      [
        321,
        235
      ],
      [
        205,
        235
      ],
      [
        205,
        202
      ],
      [
        163,
        202
      ],
      [
        163,
        235
      ],
      [
        98,
        235
      ],
      [
        98,
        197
      ],
      [
        2,
        197
      ],
      [
        2,
        147
      ],
      [
        66,
        147
      ],
      [
        66,
        111
      ],
      [
        2,
        111
      ],
      [
        2,
        2
      ]
    ],
    "wall": "biome130:101",
    "floor": "pack1:007",
    "roof": "pack3:025",
    "trim": "pack1:010",
    "shelter": 22,
    "secondShelter": 275,
    "crest": 4,
    "inside": [
      150,
      100
    ],
    "logistics": {
      "x": 160,
      "z": 7,
      "w": 37,
      "d": 13
    }
  }
]);
const B=(x,y,z,width,height,depth)=>({x,y,z,width,height,depth}),K=(x,y,z)=>[x,y,z].join(','),G=(x,z)=>[x,z].join(',');
function build(p){
 const {w,d,gate,run,steps}=p,Y=steps+1,H=Y+8,start=8,land=start+steps,bridge=run+4,gw=3,id=assertSlot('city-wall',p.biome,p.size,p.variant);
 const foot=new Set(),ring=new Set(),occupied=new Map(),modules=new Map();
 const add=(set,x,z,ww,dd)=>{for(let xx=x;xx<x+ww;xx++)for(let zz=z;zz<z+dd;zz++)set.add(G(xx,zz));};
 const seg=(a,b,y,h=3)=>B(Math.min(a[0],b[0]),y,Math.min(a[1],b[1]),Math.abs(a[0]-b[0])+2,h,Math.abs(a[1]-b[1])+2);
 const upper=[];for(let i=1;i<p.path.length;i++){const q=seg(p.path[i-1],p.path[i],Y);upper.push(q);add(ring,q.x-2,q.z-2,q.width+4,q.depth+4);}
 for(const k of ring)foot.add(k);
 add(foot,gate,6,run+2-gate,3);add(foot,run,start,2,steps+2);add(foot,run,land,bridge-run+2,2);add(foot,bridge,4,2,land);
 const gateRoute=B(gate,2,0,gw,3,8),approach=B(gate,2,7,run-gate+2,3,1),stairs=Array.from({length:steps},(_,i)=>B(run,2+i,start+i,2,3,1)),landing=B(run,Y,land,bridge-run+2,3,2),returnBridge=B(bridge,Y,2,2,3,land);
 const route=[gateRoute,approach,...stairs,...upper,landing,returnBridge];
 const sr=p.secondRun,sb=p.secondBridge,alternate=sr!==undefined;
 const secondLanding=alternate?B(sr,Y,land,sb-sr+2,3,2):null;
 if(alternate){
   add(foot,gate,7,sr-gate+2,1);add(foot,sr,start,2,steps+2);add(foot,sr,land,sb-sr+2,2);add(foot,sb,4,2,land);
   route.push(B(gate,2,7,sr-gate+2,3,1),...Array.from({length:steps},(_,i)=>B(sr,2+i,start+i,2,3,1)),secondLanding,B(sb,Y,2,2,3,land));
 }
 const lg=p.logistics, hall=lg?B(lg.x,Y,lg.z,lg.w,3,lg.d):null;
 if(lg){add(foot,lg.x-1,lg.z-1,lg.w+2,lg.d+2);add(foot,lg.x,4,2,lg.z);route.push(hall,B(lg.x,Y,2,2,3,lg.z));}
 const reserved=(x,y,z)=>route.some(c=>x>=c.x&&x<c.x+c.width&&y>=c.y&&y<c.y+c.height&&z>=c.z&&z<c.z+c.depth);
 const stair=(x,z)=>(x>=run&&x<run+2||alternate&&x>=sr&&x<sr+2)&&z>=start&&z<land;
 function put(role,x,y,z,ref){if(!ASSET_CATALOG[ref]||x<0||x>=w||z<0||z>=d||y<0||y>=H)throw Error(id+' invalid cell '+K(x,y,z));if(!foot.has(G(x,z))||reserved(x,y,z)||occupied.has(K(x,y,z)))return false;occupied.set(K(x,y,z),role);if(!modules.has(role))modules.set(role,[]);modules.get(role).push([x,y,z,ref]);return true;}
 for(const k of foot){const [x,z]=k.split(',').map(Number);put('foundation',x,0,z,'builtin:stone');if(!stair(x,z))put('floor',x,1,z,p.floor);}
 for(let i=0;i<steps;i++)for(let x=run;x<run+2;x++){for(let y=1;y<=i;y++)put('stair-support',x,y,start+i,p.wall);if(!put('stair',x,1+i,start+i,'pack1:008'))throw Error(id+' missing tread');}
 if(alternate)for(let i=0;i<steps;i++)for(let x=sr;x<sr+2;x++){for(let y=1;y<=i;y++)put('second-stair-support',x,y,start+i,p.wall);if(!put('second-stair',x,1+i,start+i,'pack1:008'))throw Error(id+' missing alternate tread');}
 for(const k of foot){const [x,z]=k.split(',').map(Number);if(stair(x,z))continue;
   if(ring.has(k)||x>=bridge&&x<bridge+2&&z>=4||z>=land&&x>=run&&x<bridge+2||alternate&&(x>=sb&&x<sb+2&&z>=4||z>=land&&x>=sr&&x<sb+2)||lg&&(x>=lg.x-1&&x<=lg.x+lg.w&&z>=lg.z-1&&z<=lg.z+lg.d||x>=lg.x&&x<lg.x+2&&z>=4&&z<lg.z)){for(let y=2;y<steps;y++)put('wall',x,y,z,p.wall);put('roof',x,steps,z,p.floor);}
 }
 for(const k of ring){const [x,z]=k.split(',').map(Number),edge=[[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>!ring.has(G(x+a,z+b)));if(edge){put('battlement',x,Y,z,'pack3:070');if((x+z)%3!==0)put('battlement',x,Y+1,z,'pack3:070');}}
 for(const x of [p.shelter,p.shelter+5])for(const z of [1,4])for(let y=Y;y<Y+3;y++)put('shelter-pillar',x,y,z,p.trim);
 for(let x=p.shelter;x<=p.shelter+5;x++)for(let z=1;z<=4;z++){put('shelter-roof',x,Y+3,z,p.roof);if(z===2||z===3)for(let y=Y+4;y<=Y+3+p.crest;y++)put('shelter-crest',x,y,z,p.roof);}
 // Second physically supported watch shelter on a separate battlement bay.
 for(const x of [p.secondShelter,p.secondShelter+7])for(const z of [1,4])for(let y=Y;y<Y+3;y++)if(!put('second-shelter-pillar',x,y,z,p.trim))throw Error(id+' obstructed shelter pier');
 for(let x=p.secondShelter;x<=p.secondShelter+7;x++)for(let z=0;z<=5;z++){
   put('second-shelter-roof',x,Y+3,z,p.roof);
   if(z===2||z===3)put('second-shelter-ridge',x,Y+4,z,p.roof);
 }
 if(lg){
 for(let x=lg.x-1;x<=lg.x+lg.w;x++)for(let z=lg.z-1;z<=lg.z+lg.d;z++){
 if(x===lg.x-1||x===lg.x+lg.w||z===lg.z-1||z===lg.z+lg.d)for(let y=Y;y<Y+3;y++)put('provision-wall',x,y,z,p.wall);
 put('provision-roof',x,Y+3,z,p.roof);
 }
 }
 if(!put('equipment-store',gate-3,Y,4,'pack4:057'))throw Error(id+' missing supported supply cache');
 const nodes=[{id:'outer-gate',x:gate,y:2,z:0},{id:'inner-gate',x:gate,y:2,z:5},{id:'approach-turn',x:gate,y:2,z:7},{id:'stair-base',x:run,y:2,z:7},...Array.from({length:steps},(_,i)=>({id:'step-'+i,x:run,y:2+i,z:start+i})),{id:'landing',x:run,y:Y,z:land},{id:'bridge-turn',x:bridge,y:Y,z:land},{id:'north-junction',x:bridge,y:Y,z:2},...p.path.slice(0,-1).map(([x,z],i)=>({id:'perimeter-'+i,x,y:Y,z})),{id:'sentry',x:p.shelter+1,y:Y,z:2},{id:'second-sentry',x:p.secondShelter+1,y:Y,z:2},...(alternate?[{id:'alternate-base',x:sr,y:2,z:7},...Array.from({length:steps},(_,i)=>({id:'alternate-step-'+i,x:sr,y:2+i,z:start+i})),{id:'alternate-landing',x:sr,y:Y,z:land},{id:'alternate-bridge-turn',x:sb,y:Y,z:land},{id:'alternate-north-junction',x:sb,y:Y,z:2}]:[]),...(lg?[{id:'provision-junction',x:lg.x,y:Y,z:2},{id:'provision-entry',x:lg.x,y:Y,z:lg.z},{id:'provision-end',x:lg.x+lg.w-2,y:Y,z:lg.z}]:[])].map(n=>({...n,width:2,headroom:3}));
 const edges=[['outer-gate','inner-gate','level'],['inner-gate','approach-turn','level'],['approach-turn','stair-base','level'],['stair-base','step-0','level'],...Array.from({length:steps-1},(_,i)=>['step-'+i,'step-'+(i+1),'stair']),['step-'+(steps-1),'landing','level'],['landing','bridge-turn','level'],['bridge-turn','north-junction','level'],['north-junction','perimeter-0','level'],['north-junction','perimeter-1','level'],...p.path.slice(0,-1).map((_,i)=>['perimeter-'+i,'perimeter-'+((i+1)%(p.path.length-1)),'level']),['perimeter-0','sentry','level'],['north-junction','second-sentry','level'],...(alternate?[['approach-turn','alternate-base','level'],['alternate-base','alternate-step-0','level'],...Array.from({length:steps-1},(_,i)=>['alternate-step-'+i,'alternate-step-'+(i+1),'stair']),['alternate-step-'+(steps-1),'alternate-landing','level'],['alternate-landing','alternate-bridge-turn','level'],['alternate-bridge-turn','alternate-north-junction','level'],['alternate-north-junction','perimeter-1','level']]:[]),...(lg?[['north-junction','provision-junction','level'],['provision-junction','provision-entry','level'],['provision-entry','provision-end','level']]:[])].map(([from,to,kind])=>({from,to,kind}));
 const bp={id,type:'city-wall',biome:p.biome,size:p.size,variant:p.variant,status:'theoretical',activated:false,envelope:B(0,0,0,w,H,d),modules:[...modules].map(([role,cells])=>({id:role+'-01',role,cells})),clearances:route,openings:[{id:'outer-gate',facing:'north',x:gate,y:2,z:0,width:gw,height:3},{id:'inner-gate',facing:'south',x:gate,y:2,z:5,width:gw,height:3}],spaces:[{id:'gate-passage',kind:'gateway',bounds:gateRoute,accessNode:'outer-gate'},...upper.map((q,i)=>({id:'wall-run-'+i,kind:'wall-run',bounds:q,accessNode:'perimeter-'+i})),{id:'north-battlement',kind:'battlement',bounds:upper[0],accessNode:'north-junction'},{id:'sentry-shelter',kind:'covered-sentry',bounds:B(p.shelter+1,Y,2,4,3,2),accessNode:'sentry'},{id:'stair-landing',kind:'upper-access',bounds:landing,accessNode:'landing'},{id:'second-sentry-shelter',kind:'covered-sentry',bounds:B(p.secondShelter+1,Y,2,6,3,2),accessNode:'second-sentry'},...(alternate?[{id:'alternate-stair-landing',kind:'upper-access',bounds:secondLanding,accessNode:'alternate-landing'}]:[]),...(lg?[{id:'provision-hall',kind:'covered-logistics',bounds:hall,accessNode:'provision-entry'}]:[])],navigation:{entry:'outer-gate',nodes,edges},fortification:{wallPath:p.path.map(q=>q.slice()),closedPerimeter:true,gateActuatorResolved:false},features:[{name:'supply cache',position:[gate-3,Y,4],assetRef:'pack4:057'},{name:'future gate actuator',position:[gate,2,0],assetRef:null,unresolvedDependency:'Gate actuator and settlement integration not implemented'}],architecture:{kind:p.title,creatorApproved:false,worldPlaced:false,perCellYawResolved:false},dependencies:['pack1:008','pack4:057','physical family selection, orientation, collision, supports and released controller traversal pending'],implementation:'THEORETICAL_MASTER_CITY_WALL_SOURCE_ONLY'};
 validateBlueprint(bp,ASSET_CATALOG);return bp;
}
export function getMasterSession55CityWalls(){return MASTER_CITY_WALL_PLANS.map(build);}
