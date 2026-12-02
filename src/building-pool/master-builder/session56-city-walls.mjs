// Master S56 — medium V2 twin functional covered halls and regional perimeter plans.
import {assertSlot} from '../roadmap-3b/roster.mjs';
import {ASSET_CATALOG} from '../roadmap-3b/assets.mjs';
import {validateBlueprint} from '../roadmap-3b/contract.mjs';
export const MASTER_CITY_WALL_PLANS=Object.freeze([
  {
    "biome": "temperate",
    "size": "medium",
    "variant": 2,
    "title": "Briarford Twin-Hall Riverward Rampart",
    "w": 337,
    "d": 219,
    "gate": 42,
    "run": 57,
    "steps": 20,
    "path": [
      [
        2,
        2
      ],
      [
        333,
        2
      ],
      [
        333,
        44
      ],
      [
        287,
        44
      ],
      [
        287,
        91
      ],
      [
        333,
        91
      ],
      [
        333,
        150
      ],
      [
        303,
        150
      ],
      [
        303,
        215
      ],
      [
        242,
        215
      ],
      [
        242,
        172
      ],
      [
        197,
        172
      ],
      [
        197,
        215
      ],
      [
        125,
        215
      ],
      [
        125,
        191
      ],
      [
        67,
        191
      ],
      [
        67,
        215
      ],
      [
        2,
        215
      ],
      [
        2,
        139
      ],
      [
        46,
        139
      ],
      [
        46,
        94
      ],
      [
        2,
        94
      ],
      [
        2,
        2
      ]
    ],
    "wall": "pack3:069",
    "floor": "pack1:007",
    "roof": "pack3:023",
    "trim": "pack3:071",
    "shelter": 13,
    "secondShelter": 290,
    "crest": 3,
    "inside": [
      155,
      106
    ],
    "logistics": {
      "x": 104,
      "z": 7,
      "w": 28,
      "d": 19
    },
    "annex": {
      "x": 198,
      "z": 7,
      "w": 34,
      "d": 13,
      "kind": "covered-repair-workshop"
    }
  },
  {
    "biome": "desert",
    "size": "medium",
    "variant": 2,
    "title": "Saffronveil Caravan Exchange Circuit",
    "w": 247,
    "d": 359,
    "gate": 33,
    "run": 46,
    "steps": 21,
    "path": [
      [
        2,
        2
      ],
      [
        243,
        2
      ],
      [
        243,
        51
      ],
      [
        189,
        51
      ],
      [
        189,
        103
      ],
      [
        213,
        103
      ],
      [
        213,
        157
      ],
      [
        243,
        157
      ],
      [
        243,
        225
      ],
      [
        198,
        225
      ],
      [
        198,
        277
      ],
      [
        243,
        277
      ],
      [
        243,
        355
      ],
      [
        147,
        355
      ],
      [
        147,
        302
      ],
      [
        102,
        302
      ],
      [
        102,
        338
      ],
      [
        2,
        338
      ],
      [
        2,
        254
      ],
      [
        48,
        254
      ],
      [
        48,
        195
      ],
      [
        2,
        195
      ],
      [
        2,
        119
      ],
      [
        33,
        119
      ],
      [
        33,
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
    "wall": "pack5:080",
    "floor": "pack1:007",
    "roof": "pack3:025",
    "trim": "pack1:010",
    "shelter": 10,
    "secondShelter": 211,
    "crest": 2,
    "inside": [
      121,
      178
    ],
    "logistics": {
      "x": 88,
      "z": 7,
      "w": 26,
      "d": 18
    },
    "annex": {
      "x": 150,
      "z": 7,
      "w": 28,
      "d": 22,
      "kind": "covered-caravan-exchange"
    }
  },
  {
    "biome": "snow",
    "size": "medium",
    "variant": 2,
    "title": "Icebarrow Sheltered Relief Bastion",
    "w": 309,
    "d": 287,
    "gate": 62,
    "run": 77,
    "steps": 22,
    "path": [
      [
        2,
        2
      ],
      [
        305,
        2
      ],
      [
        305,
        65
      ],
      [
        270,
        65
      ],
      [
        270,
        114
      ],
      [
        305,
        114
      ],
      [
        305,
        173
      ],
      [
        243,
        173
      ],
      [
        243,
        221
      ],
      [
        305,
        221
      ],
      [
        305,
        283
      ],
      [
        212,
        283
      ],
      [
        212,
        246
      ],
      [
        160,
        246
      ],
      [
        160,
        283
      ],
      [
        94,
        283
      ],
      [
        94,
        233
      ],
      [
        48,
        233
      ],
      [
        48,
        283
      ],
      [
        2,
        283
      ],
      [
        2,
        171
      ],
      [
        60,
        171
      ],
      [
        60,
        130
      ],
      [
        2,
        130
      ],
      [
        2,
        52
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
    "shelter": 36,
    "secondShelter": 272,
    "crest": 4,
    "inside": [
      143,
      151
    ],
    "logistics": {
      "x": 125,
      "z": 7,
      "w": 30,
      "d": 15
    },
    "annex": {
      "x": 193,
      "z": 7,
      "w": 33,
      "d": 18,
      "kind": "covered-relief-hall"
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
 const ax=p.annex, annex=B(ax.x,Y,ax.z,ax.w,3,ax.d);
 add(foot,ax.x-1,ax.z-1,ax.w+2,ax.d+2);add(foot,ax.x,4,2,ax.z);route.push(annex,B(ax.x,Y,2,2,3,ax.z));
 const annexSupport=(x,z)=>x>=ax.x-1&&x<=ax.x+ax.w&&z>=ax.z-1&&z<=ax.z+ax.d||x>=ax.x&&x<ax.x+2&&z>=4&&z<ax.z;
 const reserved=(x,y,z)=>route.some(c=>x>=c.x&&x<c.x+c.width&&y>=c.y&&y<c.y+c.height&&z>=c.z&&z<c.z+c.depth);
 const stair=(x,z)=>(x>=run&&x<run+2||alternate&&x>=sr&&x<sr+2)&&z>=start&&z<land;
 function put(role,x,y,z,ref){if(!ASSET_CATALOG[ref]||x<0||x>=w||z<0||z>=d||y<0||y>=H)throw Error(id+' invalid cell '+K(x,y,z));if(!foot.has(G(x,z))||reserved(x,y,z)||occupied.has(K(x,y,z)))return false;occupied.set(K(x,y,z),role);if(!modules.has(role))modules.set(role,[]);modules.get(role).push([x,y,z,ref]);return true;}
 for(const k of foot){const [x,z]=k.split(',').map(Number);put('foundation',x,0,z,'builtin:stone');if(!stair(x,z))put('floor',x,1,z,p.floor);}
 for(let i=0;i<steps;i++)for(let x=run;x<run+2;x++){for(let y=1;y<=i;y++)put('stair-support',x,y,start+i,p.wall);if(!put('stair',x,1+i,start+i,'pack1:008'))throw Error(id+' missing tread');}
 if(alternate)for(let i=0;i<steps;i++)for(let x=sr;x<sr+2;x++){for(let y=1;y<=i;y++)put('second-stair-support',x,y,start+i,p.wall);if(!put('second-stair',x,1+i,start+i,'pack1:008'))throw Error(id+' missing alternate tread');}
 for(const k of foot){const [x,z]=k.split(',').map(Number);if(stair(x,z))continue;
   if(annexSupport(x,z)||ring.has(k)||x>=bridge&&x<bridge+2&&z>=4||z>=land&&x>=run&&x<bridge+2||alternate&&(x>=sb&&x<sb+2&&z>=4||z>=land&&x>=sr&&x<sb+2)||lg&&(x>=lg.x-1&&x<=lg.x+lg.w&&z>=lg.z-1&&z<=lg.z+lg.d||x>=lg.x&&x<lg.x+2&&z>=4&&z<lg.z)){for(let y=2;y<steps;y++)put('wall',x,y,z,p.wall);put('roof',x,steps,z,p.floor);}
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
 for(let x=ax.x-1;x<=ax.x+ax.w;x++)for(let z=ax.z-1;z<=ax.z+ax.d;z++){
  if(x===ax.x-1||x===ax.x+ax.w||z===ax.z-1||z===ax.z+ax.d)for(let y=Y;y<Y+3;y++)put('annex-wall',x,y,z,p.wall);
  put('annex-roof',x,Y+3,z,p.roof);
 }
 if(!put('equipment-store',gate-3,Y,4,'pack4:057'))throw Error(id+' missing supported supply cache');
 const nodes=[{id:'outer-gate',x:gate,y:2,z:0},{id:'inner-gate',x:gate,y:2,z:5},{id:'approach-turn',x:gate,y:2,z:7},{id:'stair-base',x:run,y:2,z:7},...Array.from({length:steps},(_,i)=>({id:'step-'+i,x:run,y:2+i,z:start+i})),{id:'landing',x:run,y:Y,z:land},{id:'bridge-turn',x:bridge,y:Y,z:land},{id:'north-junction',x:bridge,y:Y,z:2},...p.path.slice(0,-1).map(([x,z],i)=>({id:'perimeter-'+i,x,y:Y,z})),{id:'sentry',x:p.shelter+1,y:Y,z:2},{id:'second-sentry',x:p.secondShelter+1,y:Y,z:2},...(alternate?[{id:'alternate-base',x:sr,y:2,z:7},...Array.from({length:steps},(_,i)=>({id:'alternate-step-'+i,x:sr,y:2+i,z:start+i})),{id:'alternate-landing',x:sr,y:Y,z:land},{id:'alternate-bridge-turn',x:sb,y:Y,z:land},{id:'alternate-north-junction',x:sb,y:Y,z:2}]:[]),...(lg?[{id:'provision-junction',x:lg.x,y:Y,z:2},{id:'provision-entry',x:lg.x,y:Y,z:lg.z},{id:'provision-end',x:lg.x+lg.w-2,y:Y,z:lg.z}]:[]),{id:'annex-junction',x:ax.x,y:Y,z:2},{id:'annex-entry',x:ax.x,y:Y,z:ax.z},{id:'annex-end',x:ax.x+ax.w-2,y:Y,z:ax.z}].map(n=>({...n,width:2,headroom:3}));
 const edges=[['outer-gate','inner-gate','level'],['inner-gate','approach-turn','level'],['approach-turn','stair-base','level'],['stair-base','step-0','level'],...Array.from({length:steps-1},(_,i)=>['step-'+i,'step-'+(i+1),'stair']),['step-'+(steps-1),'landing','level'],['landing','bridge-turn','level'],['bridge-turn','north-junction','level'],['north-junction','perimeter-0','level'],['north-junction','perimeter-1','level'],...p.path.slice(0,-1).map((_,i)=>['perimeter-'+i,'perimeter-'+((i+1)%(p.path.length-1)),'level']),['perimeter-0','sentry','level'],['north-junction','second-sentry','level'],...(alternate?[['approach-turn','alternate-base','level'],['alternate-base','alternate-step-0','level'],...Array.from({length:steps-1},(_,i)=>['alternate-step-'+i,'alternate-step-'+(i+1),'stair']),['alternate-step-'+(steps-1),'alternate-landing','level'],['alternate-landing','alternate-bridge-turn','level'],['alternate-bridge-turn','alternate-north-junction','level'],['alternate-north-junction','perimeter-1','level']]:[]),...(lg?[['north-junction','provision-junction','level'],['provision-junction','provision-entry','level'],['provision-entry','provision-end','level']]:[]),['north-junction','annex-junction','level'],['annex-junction','annex-entry','level'],['annex-entry','annex-end','level']].map(([from,to,kind])=>({from,to,kind}));
 const bp={id,type:'city-wall',biome:p.biome,size:p.size,variant:p.variant,status:'theoretical',activated:false,envelope:B(0,0,0,w,H,d),modules:[...modules].map(([role,cells])=>({id:role+'-01',role,cells})),clearances:route,openings:[{id:'outer-gate',facing:'north',x:gate,y:2,z:0,width:gw,height:3},{id:'inner-gate',facing:'south',x:gate,y:2,z:5,width:gw,height:3}],spaces:[{id:'gate-passage',kind:'gateway',bounds:gateRoute,accessNode:'outer-gate'},...upper.map((q,i)=>({id:'wall-run-'+i,kind:'wall-run',bounds:q,accessNode:'perimeter-'+i})),{id:'north-battlement',kind:'battlement',bounds:upper[0],accessNode:'north-junction'},{id:'sentry-shelter',kind:'covered-sentry',bounds:B(p.shelter+1,Y,2,4,3,2),accessNode:'sentry'},{id:'stair-landing',kind:'upper-access',bounds:landing,accessNode:'landing'},{id:'second-sentry-shelter',kind:'covered-sentry',bounds:B(p.secondShelter+1,Y,2,6,3,2),accessNode:'second-sentry'},...(alternate?[{id:'alternate-stair-landing',kind:'upper-access',bounds:secondLanding,accessNode:'alternate-landing'}]:[]),...(lg?[{id:'provision-hall',kind:'covered-logistics',bounds:hall,accessNode:'provision-entry'}]:[]),{id:'secondary-covered-hall',kind:ax.kind,bounds:annex,accessNode:'annex-entry'}],navigation:{entry:'outer-gate',nodes,edges},fortification:{wallPath:p.path.map(q=>q.slice()),closedPerimeter:true,gateActuatorResolved:false},features:[{name:'supply cache',position:[gate-3,Y,4],assetRef:'pack4:057'},{name:'future gate actuator',position:[gate,2,0],assetRef:null,unresolvedDependency:'Gate actuator and settlement integration not implemented'}],architecture:{kind:p.title,creatorApproved:false,worldPlaced:false,perCellYawResolved:false},dependencies:['pack1:008','pack4:057','physical family selection, orientation, collision, supports and released controller traversal pending'],implementation:'THEORETICAL_MASTER_CITY_WALL_SOURCE_ONLY'};
 validateBlueprint(bp,ASSET_CATALOG);return bp;
}
export function getMasterSession56CityWalls(){return MASTER_CITY_WALL_PLANS.map(build);}
