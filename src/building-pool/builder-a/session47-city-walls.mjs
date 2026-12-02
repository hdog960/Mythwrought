// Builder A S47 — two original large regional perimeter plans; source-only.
// Reuses the protected Master S57 coordinate compiler body (blob 1bffc53c2186589c7de2cf6fabfeaf10295f41ab); original plan coordinates are authored here. No runtime placement.
import {assertSlot} from '../roadmap-3b/roster.mjs';
import {ASSET_CATALOG} from '../roadmap-3b/assets.mjs';
import {validateBlueprint} from '../roadmap-3b/contract.mjs';
export const PROSPERITY_CITY_WALL_PLANS=Object.freeze([
  {
    "biome": "temperate",
    "size": "large",
    "variant": 3,
    "title": "Oakwater Stepped Trade Circuit",
    "w": 511,
    "d": 421,
    "gate": 46,
    "run": 67,
    "steps": 28,
    "secondRun": 117,
    "secondBridge": 123,
    "path": [
      [
        2,
        2
      ],
      [
        507,
        2
      ],
      [
        507,
        63
      ],
      [
        449,
        63
      ],
      [
        449,
        112
      ],
      [
        482,
        112
      ],
      [
        482,
        166
      ],
      [
        407,
        166
      ],
      [
        407,
        218
      ],
      [
        460,
        218
      ],
      [
        460,
        272
      ],
      [
        507,
        272
      ],
      [
        507,
        417
      ],
      [
        377,
        417
      ],
      [
        377,
        357
      ],
      [
        306,
        357
      ],
      [
        306,
        391
      ],
      [
        243,
        391
      ],
      [
        243,
        328
      ],
      [
        178,
        328
      ],
      [
        178,
        417
      ],
      [
        96,
        417
      ],
      [
        96,
        369
      ],
      [
        2,
        369
      ],
      [
        2,
        296
      ],
      [
        75,
        296
      ],
      [
        75,
        242
      ],
      [
        33,
        242
      ],
      [
        33,
        193
      ],
      [
        2,
        193
      ],
      [
        2,
        124
      ],
      [
        53,
        124
      ],
      [
        53,
        77
      ],
      [
        2,
        77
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
    "shelter": 17,
    "secondShelter": 476,
    "crest": 4,
    "inside": [
      250,
      210
    ],
    "logistics": {
      "x": 161,
      "z": 7,
      "w": 49,
      "d": 26
    },
    "annex": {
      "x": 253,
      "z": 7,
      "w": 56,
      "d": 21,
      "kind": "covered-trade-repair-hall"
    },
    "command": {
      "x": 361,
      "z": 7,
      "w": 47,
      "d": 30,
      "kind": "covered-exchange-command-hall"
    }
  },
  {
    "biome": "desert",
    "size": "large",
    "variant": 2,
    "title": "Duneglass Caravan Bastion",
    "w": 557,
    "d": 341,
    "gate": 58,
    "run": 83,
    "steps": 26,
    "path": [
      [
        2,
        2
      ],
      [
        553,
        2
      ],
      [
        553,
        48
      ],
      [
        493,
        48
      ],
      [
        493,
        92
      ],
      [
        530,
        92
      ],
      [
        530,
        148
      ],
      [
        553,
        148
      ],
      [
        553,
        337
      ],
      [
        452,
        337
      ],
      [
        452,
        278
      ],
      [
        389,
        278
      ],
      [
        389,
        315
      ],
      [
        321,
        315
      ],
      [
        321,
        251
      ],
      [
        264,
        251
      ],
      [
        264,
        337
      ],
      [
        171,
        337
      ],
      [
        171,
        292
      ],
      [
        118,
        292
      ],
      [
        118,
        323
      ],
      [
        2,
        323
      ],
      [
        2,
        251
      ],
      [
        65,
        251
      ],
      [
        65,
        211
      ],
      [
        31,
        211
      ],
      [
        31,
        164
      ],
      [
        2,
        164
      ],
      [
        2,
        104
      ],
      [
        80,
        104
      ],
      [
        80,
        53
      ],
      [
        2,
        53
      ],
      [
        2,
        2
      ]
    ],
    "wall": "biome130:006",
    "floor": "pack1:007",
    "roof": "pack3:026",
    "trim": "pack1:010",
    "shelter": 20,
    "secondShelter": 523,
    "crest": 3,
    "inside": [
      280,
      170
    ],
    "logistics": {
      "x": 141,
      "z": 7,
      "w": 73,
      "d": 22
    },
    "annex": {
      "x": 291,
      "z": 7,
      "w": 79,
      "d": 25,
      "kind": "covered-waterless-caravan-repair-and-stock-bay"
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
 const cm=p.command, command=cm?B(cm.x,Y,cm.z,cm.w,3,cm.d):null;
 if(cm){add(foot,cm.x-1,cm.z-1,cm.w+2,cm.d+2);add(foot,cm.x,4,2,cm.z);route.push(command,B(cm.x,Y,2,2,3,cm.z));}
 const commandSupport=(x,z)=>cm&&(x>=cm.x-1&&x<=cm.x+cm.w&&z>=cm.z-1&&z<=cm.z+cm.d||x>=cm.x&&x<cm.x+2&&z>=4&&z<cm.z);
 const reserved=(x,y,z)=>route.some(c=>x>=c.x&&x<c.x+c.width&&y>=c.y&&y<c.y+c.height&&z>=c.z&&z<c.z+c.depth);
 const stair=(x,z)=>(x>=run&&x<run+2||alternate&&x>=sr&&x<sr+2)&&z>=start&&z<land;
 function put(role,x,y,z,ref){if(!ASSET_CATALOG[ref]||x<0||x>=w||z<0||z>=d||y<0||y>=H)throw Error(id+' invalid cell '+K(x,y,z));if(!foot.has(G(x,z))||reserved(x,y,z)||occupied.has(K(x,y,z)))return false;occupied.set(K(x,y,z),role);if(!modules.has(role))modules.set(role,[]);modules.get(role).push([x,y,z,ref]);return true;}
 for(const k of foot){const [x,z]=k.split(',').map(Number);put('foundation',x,0,z,'builtin:stone');if(!stair(x,z))put('floor',x,1,z,p.floor);}
 for(let i=0;i<steps;i++)for(let x=run;x<run+2;x++){for(let y=1;y<=i;y++)put('stair-support',x,y,start+i,p.wall);if(!put('stair',x,1+i,start+i,'pack1:008'))throw Error(id+' missing tread');}
 if(alternate)for(let i=0;i<steps;i++)for(let x=sr;x<sr+2;x++){for(let y=1;y<=i;y++)put('second-stair-support',x,y,start+i,p.wall);if(!put('second-stair',x,1+i,start+i,'pack1:008'))throw Error(id+' missing alternate tread');}
 for(const k of foot){const [x,z]=k.split(',').map(Number);if(stair(x,z))continue;
   if(commandSupport(x,z)||annexSupport(x,z)||ring.has(k)||x>=bridge&&x<bridge+2&&z>=4||z>=land&&x>=run&&x<bridge+2||alternate&&(x>=sb&&x<sb+2&&z>=4||z>=land&&x>=sr&&x<sb+2)||lg&&(x>=lg.x-1&&x<=lg.x+lg.w&&z>=lg.z-1&&z<=lg.z+lg.d||x>=lg.x&&x<lg.x+2&&z>=4&&z<lg.z)){for(let y=2;y<steps;y++)put('wall',x,y,z,p.wall);put('roof',x,steps,z,p.floor);}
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
 if(cm)for(let x=cm.x-1;x<=cm.x+cm.w;x++)for(let z=cm.z-1;z<=cm.z+cm.d;z++){
  if(x===cm.x-1||x===cm.x+cm.w||z===cm.z-1||z===cm.z+cm.d)for(let y=Y;y<Y+3;y++)put('command-wall',x,y,z,p.wall);
  put('command-roof',x,Y+3,z,p.roof);
 }
 if(!put('equipment-store',gate-3,Y,4,'pack4:057'))throw Error(id+' missing supported supply cache');
 const nodes=[{id:'outer-gate',x:gate,y:2,z:0},{id:'inner-gate',x:gate,y:2,z:5},{id:'approach-turn',x:gate,y:2,z:7},{id:'stair-base',x:run,y:2,z:7},...Array.from({length:steps},(_,i)=>({id:'step-'+i,x:run,y:2+i,z:start+i})),{id:'landing',x:run,y:Y,z:land},{id:'bridge-turn',x:bridge,y:Y,z:land},{id:'north-junction',x:bridge,y:Y,z:2},...p.path.slice(0,-1).map(([x,z],i)=>({id:'perimeter-'+i,x,y:Y,z})),{id:'sentry',x:p.shelter+1,y:Y,z:2},{id:'second-sentry',x:p.secondShelter+1,y:Y,z:2},...(alternate?[{id:'alternate-base',x:sr,y:2,z:7},...Array.from({length:steps},(_,i)=>({id:'alternate-step-'+i,x:sr,y:2+i,z:start+i})),{id:'alternate-landing',x:sr,y:Y,z:land},{id:'alternate-bridge-turn',x:sb,y:Y,z:land},{id:'alternate-north-junction',x:sb,y:Y,z:2}]:[]),...(lg?[{id:'provision-junction',x:lg.x,y:Y,z:2},{id:'provision-entry',x:lg.x,y:Y,z:lg.z},{id:'provision-end',x:lg.x+lg.w-2,y:Y,z:lg.z}]:[]),{id:'annex-junction',x:ax.x,y:Y,z:2},{id:'annex-entry',x:ax.x,y:Y,z:ax.z},{id:'annex-end',x:ax.x+ax.w-2,y:Y,z:ax.z},...(cm?[{id:'command-junction',x:cm.x,y:Y,z:2},{id:'command-entry',x:cm.x,y:Y,z:cm.z},{id:'command-end',x:cm.x+cm.w-2,y:Y,z:cm.z}]:[])].map(n=>({...n,width:2,headroom:3}));
 const edges=[['outer-gate','inner-gate','level'],['inner-gate','approach-turn','level'],['approach-turn','stair-base','level'],['stair-base','step-0','level'],...Array.from({length:steps-1},(_,i)=>['step-'+i,'step-'+(i+1),'stair']),['step-'+(steps-1),'landing','level'],['landing','bridge-turn','level'],['bridge-turn','north-junction','level'],['north-junction','perimeter-0','level'],['north-junction','perimeter-1','level'],...p.path.slice(0,-1).map((_,i)=>['perimeter-'+i,'perimeter-'+((i+1)%(p.path.length-1)),'level']),['perimeter-0','sentry','level'],['north-junction','second-sentry','level'],...(alternate?[['approach-turn','alternate-base','level'],['alternate-base','alternate-step-0','level'],...Array.from({length:steps-1},(_,i)=>['alternate-step-'+i,'alternate-step-'+(i+1),'stair']),['alternate-step-'+(steps-1),'alternate-landing','level'],['alternate-landing','alternate-bridge-turn','level'],['alternate-bridge-turn','alternate-north-junction','level'],['alternate-north-junction','perimeter-1','level']]:[]),...(lg?[['north-junction','provision-junction','level'],['provision-junction','provision-entry','level'],['provision-entry','provision-end','level']]:[]),['north-junction','annex-junction','level'],['annex-junction','annex-entry','level'],['annex-entry','annex-end','level'],...(cm?[['alternate-north-junction','command-junction','level'],['command-junction','command-entry','level'],['command-entry','command-end','level']]:[])].map(([from,to,kind])=>({from,to,kind}));
 const bp={id,type:'city-wall',biome:p.biome,size:p.size,variant:p.variant,status:'theoretical',activated:false,envelope:B(0,0,0,w,H,d),modules:[...modules].map(([role,cells])=>({id:role+'-01',role,cells})),clearances:route,openings:[{id:'outer-gate',facing:'north',x:gate,y:2,z:0,width:gw,height:3},{id:'inner-gate',facing:'south',x:gate,y:2,z:5,width:gw,height:3}],spaces:[{id:'gate-passage',kind:'gateway',bounds:gateRoute,accessNode:'outer-gate'},...upper.map((q,i)=>({id:'wall-run-'+i,kind:'wall-run',bounds:q,accessNode:'perimeter-'+i})),{id:'north-battlement',kind:'battlement',bounds:upper[0],accessNode:'north-junction'},{id:'sentry-shelter',kind:'covered-sentry',bounds:B(p.shelter+1,Y,2,4,3,2),accessNode:'sentry'},{id:'stair-landing',kind:'upper-access',bounds:landing,accessNode:'landing'},{id:'second-sentry-shelter',kind:'covered-sentry',bounds:B(p.secondShelter+1,Y,2,6,3,2),accessNode:'second-sentry'},...(alternate?[{id:'alternate-stair-landing',kind:'upper-access',bounds:secondLanding,accessNode:'alternate-landing'}]:[]),...(lg?[{id:'provision-hall',kind:'covered-logistics',bounds:hall,accessNode:'provision-entry'}]:[]),{id:'secondary-covered-hall',kind:ax.kind,bounds:annex,accessNode:'annex-entry'},...(cm?[{id:'command-hall',kind:cm.kind,bounds:command,accessNode:'command-entry'}]:[])],navigation:{entry:'outer-gate',nodes,edges},fortification:{wallPath:p.path.map(q=>q.slice()),closedPerimeter:true,gateActuatorResolved:false},features:[{name:'supply cache',position:[gate-3,Y,4],assetRef:'pack4:057'},{name:'future gate actuator',position:[gate,2,0],assetRef:null,unresolvedDependency:'Gate actuator and settlement integration not implemented'}],architecture:{kind:p.title,creatorApproved:false,worldPlaced:false,perCellYawResolved:false},dependencies:['pack1:008','pack4:057','physical family selection, orientation, collision, supports and released controller traversal pending'],implementation:'THEORETICAL_BUILDER_A_CITY_WALL_SOURCE_ONLY'};
 validateBlueprint(bp,ASSET_CATALOG);return bp;
}
export function getBuilderASession47CityWalls(){return PROSPERITY_CITY_WALL_PLANS.map(build);}

export function getBuilderASession47CityWall(index){if(!Number.isInteger(index)||index<0||index>=PROSPERITY_CITY_WALL_PLANS.length)throw new RangeError('unknown S47 wall');return build(PROSPERITY_CITY_WALL_PLANS[index]);}
