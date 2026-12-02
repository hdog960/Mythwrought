// Master S47: final large variant3 and first variant4 with separate upper command court.
// Static construction only. No gate actuator, world placement or game registration.
import {assertSlot} from '../roadmap-3b/roster.mjs';
import {ASSET_CATALOG} from '../roadmap-3b/assets.mjs';
import {validateBlueprint} from '../roadmap-3b/contract.mjs';
export const MASTER_GATEHOUSE_PLANS=Object.freeze([
  {
    "biome": "enchanted-forest",
    "variant": 3,
    "size": "large",
    "title": "Moonbough Twin-Portal Canopy Exchange",
    "w": 187,
    "d": 419,
    "gate": 88,
    "gateWidth": 12,
    "run": 61,
    "start": 82,
    "steps": 37,
    "secondRun": 125,
    "secondStart": 284,
    "mask": [
      [
        39,
        148,
        0,
        418
      ],
      [
        0,
        47,
        0,
        58
      ],
      [
        142,
        186,
        351,
        418
      ],
      [
        141,
        186,
        106,
        156
      ],
      [
        0,
        47,
        105,
        161
      ],
      [
        0,
        47,
        230,
        286
      ],
      [
        142,
        181,
        20,
        70
      ],
      [
        0,
        47,
        350,
        396
      ],
      [
        142,
        186,
        184,
        213
      ],
      [
        8,
        47,
        172,
        208
      ],
      [
        142,
        181,
        291,
        329
      ]
    ],
    "wall": "biome130:096",
    "floor": "pack2:013",
    "roof": "pack3:023",
    "trim": "pack2:015",
    "crest": 4,
    "lookoutX": 178,
    "frontX": 8,
    "midX": 177,
    "midOtherX": 9,
    "loopX": 77,
    "pierInterval": 7,
    "rooms": [
      {
        "id": "inspection",
        "kind": "inspection-hall",
        "x": 104,
        "z": 8,
        "w": 41,
        "d": 13
      },
      {
        "id": "armory",
        "kind": "equipment-store",
        "x": 104,
        "z": 399,
        "w": 41,
        "d": 12
      },
      {
        "id": "muster",
        "kind": "guard-muster",
        "x": 9,
        "z": 124,
        "w": 35,
        "d": 10
      },
      {
        "id": "command",
        "kind": "command-room",
        "x": 43,
        "z": 289,
        "w": 14,
        "d": 12
      },
      {
        "id": "dispatch",
        "kind": "dispatch-room",
        "x": 104,
        "z": 127,
        "w": 41,
        "d": 11
      },
      {
        "id": "reserve",
        "kind": "reserve-guard-room",
        "x": 9,
        "z": 12,
        "w": 35,
        "d": 13
      },
      {
        "id": "logistics",
        "kind": "logistics-hall",
        "x": 43,
        "z": 395,
        "w": 41,
        "d": 15
      }
    ],
    "gallery": {
      "x": 104,
      "z": 127,
      "w": 41,
      "d": 11
    },
    "commandGallery": {
      "x": 43,
      "z": 289,
      "w": 14,
      "d": 12
    },
    "transfer": {
      "x": 104,
      "z": 326,
      "w": 41,
      "d": 26
    }
  },
  {
    "biome": "mountain",
    "variant": 3,
    "size": "large",
    "title": "Ironcrest Crosswind Supply Fortress",
    "w": 389,
    "d": 149,
    "gate": 180,
    "gateWidth": 13,
    "run": 144,
    "start": 17,
    "steps": 32,
    "secondRun": 237,
    "secondStart": 83,
    "mask": [
      [
        107,
        283,
        0,
        148
      ],
      [
        0,
        116,
        0,
        32
      ],
      [
        276,
        388,
        118,
        148
      ],
      [
        276,
        388,
        39,
        82
      ],
      [
        0,
        116,
        40,
        83
      ],
      [
        30,
        116,
        88,
        105
      ],
      [
        276,
        344,
        9,
        32
      ],
      [
        0,
        116,
        116,
        148
      ],
      [
        332,
        388,
        82,
        103
      ],
      [
        276,
        349,
        103,
        113
      ]
    ],
    "wall": "biome130:101",
    "floor": "pack1:007",
    "roof": "pack3:025",
    "trim": "pack3:071",
    "crest": 4,
    "lookoutX": 380,
    "frontX": 8,
    "midX": 379,
    "midOtherX": 9,
    "loopX": 167,
    "pierInterval": 5,
    "rooms": [
      {
        "id": "inspection",
        "kind": "inspection-hall",
        "x": 197,
        "z": 8,
        "w": 83,
        "d": 13
      },
      {
        "id": "armory",
        "kind": "equipment-store",
        "x": 197,
        "z": 129,
        "w": 83,
        "d": 12
      },
      {
        "id": "muster",
        "kind": "guard-muster",
        "x": 9,
        "z": 54,
        "w": 103,
        "d": 10
      },
      {
        "id": "command",
        "kind": "command-room",
        "x": 111,
        "z": 88,
        "w": 29,
        "d": 12
      },
      {
        "id": "dispatch",
        "kind": "dispatch-room",
        "x": 197,
        "z": 57,
        "w": 83,
        "d": 11
      },
      {
        "id": "reserve",
        "kind": "reserve-guard-room",
        "x": 9,
        "z": 12,
        "w": 103,
        "d": 13
      },
      {
        "id": "logistics",
        "kind": "logistics-hall",
        "x": 111,
        "z": 125,
        "w": 65,
        "d": 15
      }
    ],
    "gallery": {
      "x": 197,
      "z": 57,
      "w": 83,
      "d": 11
    },
    "commandGallery": {
      "x": 111,
      "z": 88,
      "w": 29,
      "d": 12
    },
    "transfer": {
      "x": 197,
      "z": 120,
      "w": 83,
      "d": 17
    }
  },
  {
    "biome": "temperate",
    "variant": 4,
    "size": "large",
    "title": "Kingsward Crown Command Citadel",
    "w": 419,
    "d": 199,
    "gate": 195,
    "gateWidth": 14,
    "run": 153,
    "start": 22,
    "steps": 35,
    "secondRun": 253,
    "secondStart": 132,
    "mask": [
      [
        116,
        302,
        0,
        198
      ],
      [
        0,
        125,
        0,
        43
      ],
      [
        295,
        418,
        163,
        198
      ],
      [
        295,
        418,
        45,
        91
      ],
      [
        0,
        125,
        46,
        95
      ],
      [
        32,
        125,
        108,
        146
      ],
      [
        295,
        372,
        12,
        39
      ],
      [
        0,
        125,
        164,
        198
      ],
      [
        295,
        418,
        97,
        117
      ],
      [
        295,
        384,
        125,
        152
      ],
      [
        0,
        48,
        119,
        152
      ]
    ],
    "wall": "pack3:069",
    "floor": "pack1:007",
    "roof": "pack3:023",
    "trim": "pack2:015",
    "crest": 4,
    "lookoutX": 410,
    "frontX": 8,
    "midX": 409,
    "midOtherX": 9,
    "loopX": 183,
    "pierInterval": 6,
    "rooms": [
      {
        "id": "inspection",
        "kind": "inspection-hall",
        "x": 213,
        "z": 8,
        "w": 86,
        "d": 13
      },
      {
        "id": "armory",
        "kind": "equipment-store",
        "x": 213,
        "z": 179,
        "w": 86,
        "d": 12
      },
      {
        "id": "muster",
        "kind": "guard-muster",
        "x": 9,
        "z": 62,
        "w": 112,
        "d": 10
      },
      {
        "id": "command",
        "kind": "command-room",
        "x": 120,
        "z": 137,
        "w": 29,
        "d": 12
      },
      {
        "id": "dispatch",
        "kind": "dispatch-room",
        "x": 213,
        "z": 65,
        "w": 86,
        "d": 11
      },
      {
        "id": "reserve",
        "kind": "reserve-guard-room",
        "x": 9,
        "z": 12,
        "w": 112,
        "d": 13
      },
      {
        "id": "logistics",
        "kind": "logistics-hall",
        "x": 120,
        "z": 175,
        "w": 71,
        "d": 15
      }
    ],
    "gallery": {
      "x": 213,
      "z": 65,
      "w": 86,
      "d": 11
    },
    "commandGallery": {
      "x": 120,
      "z": 137,
      "w": 29,
      "d": 12
    },
    "transfer": {
      "x": 213,
      "z": 172,
      "w": 86,
      "d": 19
    },
    "court": {
      "x": 120,
      "z": 84,
      "w": 29,
      "d": 19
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
 // Independent upper bypass physically closes the circulation loop between both stair landings.
 const loop=B(p.loopX,Y,land,2,3,secondLand-land+1);
 route.push(loop,B(p.loopX,Y,land,gate-p.loopX+2,3,2),B(p.loopX,Y,secondLand,gate-p.loopX+2,3,2));
 // A covered transfer hall joins the main upper spine at two independent portals.
 const tr=p.transfer,transfer=B(tr.x,Y,tr.z,tr.w,3,tr.d),exitZ=tr.z+tr.d-1;
 route.push(transfer,B(gate,Y,tr.z,tr.x-gate+2,3,1),B(gate,Y,exitZ,tr.x-gate+2,3,1));
 // Variant4 adds a separately accessible covered command court on the opposite side of the upper spine.
 const ct=p.court,court=ct?B(ct.x,Y,ct.z,ct.w,3,ct.d):null,courtExit=ct?ct.z+ct.d-1:0;
 if(court)route.push(court,B(ct.x,Y,ct.z,gate-ct.x+2,3,1),B(ct.x,Y,courtExit,gate-ct.x+2,3,1));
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
 // Variant2 adds a covered longitudinal cloister, not just a second stair.
 if(p.variant>=2){
   for(let z=land;z<=secondLand;z++){
     for(let x=p.loopX-1;x<=p.loopX+2;x++)put('cloister-roof',x,Y+3,z,p.roof);
     if(z>land+2&&z<secondLand-2&&(z-land)%p.pierInterval===0)for(const x of [p.loopX-1,p.loopX+2])for(let y=Y;y<Y+3;y++)put('cloister-pillar',x,y,z,p.trim);
   }
 }
 // Windbreak panels on selected cloister bays, leaving a physically open two-cell longitudinal path.
 for(let z=land+4;z<secondLand-3;z+=p.pierInterval*2){
   const x=p.loopX-1;
   for(let zz=z;zz<Math.min(z+2,secondLand-2);zz++)for(let y=Y;y<Y+2;y++)put('cloister-windbreak',x,y,zz,p.wall);
 }
 // Physically roofed transfer hall and its dual access portals.
 for(let x=tr.x-1;x<=tr.x+tr.w;x++)for(let z=tr.z-1;z<=tr.z+tr.d;z++){
   if(x===tr.x-1||x===tr.x+tr.w||z===tr.z-1||z===tr.z+tr.d)for(let y=Y;y<Y+3;y++)put('transfer-wall',x,y,z,p.wall);
   put('transfer-roof',x,Y+3,z,p.roof);
 }
 if(court){
   for(let x=ct.x-1;x<=ct.x+ct.w;x++)for(let z=ct.z-1;z<=ct.z+ct.d;z++){
     if(x===ct.x-1||x===ct.x+ct.w||z===ct.z-1||z===ct.z+ct.d)for(let y=Y;y<Y+3;y++)put('court-wall',x,y,z,p.wall);
     put('court-roof',x,Y+3,z,p.roof);
   }
   for(let x=ct.x;x<ct.x+ct.w;x++)put('court-crest',x,Y+4,ct.z+Math.floor(ct.d/2),p.trim);
 }
 // Actual corner watch shelters with solid connected roof masses, distinct wing locations.
 for(const [a,b,c,e] of [p.mask[1],p.mask[2],...(p.midX===undefined?[]:[p.mask[3]]),...(p.midOtherX===undefined?[]:[p.mask[4]])]){const x0=a+1,x1=a+5,z0=c+1,z1=c+5;
  for(const x of [x0,x1])for(const z of [z0,z1])for(let y=Y;y<Y+4;y++)put('upper-support',x,y,z,p.trim);
  for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++){const rise=Math.min(p.crest,Math.min(x-x0,x1-x));for(let y=Y+4;y<=Y+4+rise;y++)put('watch-shelter',x,y,z,p.roof);}
 }
 if(!put('equipment-store',gate+gateWidth+7,2,land+1,'pack4:057'))throw Error(id+' missing supply cache');
 const nodes=[{id:'south',x:gate,y:2,z:d-1},{id:'north',x:gate,y:2,z:0},{id:'base-turn',x:gate,y:2,z:start-1},{id:'base',x:run,y:2,z:start-1},...Array.from({length:steps},(_,i)=>({id:'step-'+i,x:run,y:2+i,z:start+i})),{id:'landing',x:run,y:Y,z:land},{id:'upper-turn',x:gate,y:Y,z:land},{id:'upper-lookout',x:gate,y:Y,z:d-3},{id:'wing-lookout',x:p.lookoutX,y:Y,z:d-3},{id:'front-turn',x:gate,y:Y,z:2},{id:'front-lookout',x:p.frontX,y:Y,z:2},...(p.midX===undefined?[]:[{id:'mid-lookout',x:p.midX,y:Y,z:land}]),...(p.midOtherX===undefined?[]:[{id:'opposite-mid-lookout',x:p.midOtherX,y:Y,z:land}]),{id:'guard-turn',x:gate,y:2,z:land+1},{id:'guard',x:gate+gateWidth,y:2,z:land+1},...p.rooms.flatMap(r=>[{id:r.id+'-turn',x:gate,y:2,z:r.z},{id:r.id,x:r.x,y:2,z:r.z}]),...(gallery?[{id:'signal-turn',x:gate,y:Y,z:gallery.z},{id:'signal-gallery',x:gallery.x,y:Y,z:gallery.z}]:[]),{id:'command-gallery-turn',x:gate,y:Y,z:commandGallery.z},{id:'command-gallery',x:commandGallery.x,y:Y,z:commandGallery.z},...(p.secondRun===undefined?[]:[{id:'second-base-turn',x:gate,y:2,z:p.secondStart-1},{id:'second-base',x:p.secondRun,y:2,z:p.secondStart-1},...Array.from({length:steps},(_,i)=>({id:'second-step-'+i,x:p.secondRun,y:2+i,z:p.secondStart+i})),{id:'second-landing',x:p.secondRun,y:Y,z:secondLand},{id:'second-upper-turn',x:gate,y:Y,z:secondLand}]),{id:'loop-front',x:p.loopX,y:Y,z:land},{id:'loop-back',x:p.loopX,y:Y,z:secondLand},{id:'transfer-entry-turn',x:gate,y:Y,z:tr.z},{id:'transfer-entry',x:tr.x,y:Y,z:tr.z},{id:'transfer-exit',x:tr.x,y:Y,z:exitZ},{id:'transfer-exit-turn',x:gate,y:Y,z:exitZ},...(court?[{id:'court-entry-turn',x:gate,y:Y,z:ct.z},{id:'court-entry',x:ct.x,y:Y,z:ct.z},{id:'court-exit',x:ct.x,y:Y,z:courtExit},{id:'court-exit-turn',x:gate,y:Y,z:courtExit}]:[])].map(n=>({...n,width:2,headroom:3}));
 const edges=[['south','north','level'],['south','base-turn','level'],['base-turn','base','level'],['base','step-0','level'],...Array.from({length:steps-1},(_,i)=>['step-'+i,'step-'+(i+1),'stair']),['step-'+(steps-1),'landing','level'],['landing','upper-turn','level'],['upper-turn','upper-lookout','level'],['upper-lookout','wing-lookout','level'],['upper-turn','front-turn','level'],['front-turn','front-lookout','level'],...(p.midX===undefined?[]:[['upper-turn','mid-lookout','level']]),...(p.midOtherX===undefined?[]:[['upper-turn','opposite-mid-lookout','level']]),['south','guard-turn','level'],['guard-turn','guard','level'],...p.rooms.flatMap(r=>[['south',r.id+'-turn','level'],[r.id+'-turn',r.id,'level']]),...(gallery?[['upper-turn','signal-turn','level'],['signal-turn','signal-gallery','level']]:[]),['upper-turn','command-gallery-turn','level'],['command-gallery-turn','command-gallery','level'],...(p.secondRun===undefined?[]:[['south','second-base-turn','level'],['second-base-turn','second-base','level'],['second-base','second-step-0','level'],...Array.from({length:steps-1},(_,i)=>['second-step-'+i,'second-step-'+(i+1),'stair']),['second-step-'+(steps-1),'second-landing','level'],['second-landing','second-upper-turn','level'],['second-upper-turn','upper-turn','level']]),['upper-turn','loop-front','level'],['loop-front','loop-back','level'],['loop-back','second-upper-turn','level'],['second-upper-turn','transfer-entry-turn','level'],['transfer-entry-turn','transfer-entry','level'],['transfer-entry','transfer-exit','level'],['transfer-exit','transfer-exit-turn','level'],['transfer-exit-turn','second-upper-turn','level'],...(court?[['upper-turn','court-entry-turn','level'],['court-entry-turn','court-entry','level'],['court-entry','court-exit','level'],['court-exit','court-exit-turn','level'],['court-exit-turn','upper-turn','level']]:[])].map(([from,to,kind])=>({from,to,kind}));
 const bp={id,type:'gatehouse',biome:p.biome,size:p.size,variant:p.variant,status:'theoretical',activated:false,envelope:B(0,0,0,w,H,d),modules:[...modules].map(([role,cells])=>({id:role+'-01',role,cells})),clearances:route,openings:[{id:'south-gate',facing:'south',x:gate,y:2,z:d-1,width:gateWidth,height:4},{id:'north-gate',facing:'north',x:gate,y:2,z:0,width:gateWidth,height:4}],spaces:[{id:'through-gateway',kind:'gateway',bounds:route[0],accessNode:'south'},{id:'guard-room',kind:'guard-access',bounds:route[steps+9],accessNode:'guard'},{id:'upper-walkway',kind:'battlement',bounds:route[steps+3],accessNode:'upper-lookout'},{id:'forward-sentry-deck',kind:'battlement',bounds:route[steps+6],accessNode:'front-lookout'},...(p.midX===undefined?[]:[{id:'middle-sentry-deck',kind:'battlement',bounds:route[steps+7],accessNode:'mid-lookout'}]),...(p.midOtherX===undefined?[]:[{id:'opposite-sentry-deck',kind:'battlement',bounds:route[steps+8],accessNode:'opposite-mid-lookout'}]),...p.rooms.map((r,i)=>({id:r.id,kind:r.kind,bounds:roomBounds[i],accessNode:r.id})),...(gallery?[{id:'signal-gallery',kind:'covered-signal-gallery',bounds:gallery,accessNode:'signal-gallery'}]:[]),{id:'command-gallery',kind:'covered-command-gallery',bounds:commandGallery,accessNode:'command-gallery'},...(p.secondRun===undefined?[]:[{id:'secondary-ascent-landing',kind:'secondary-ascent',bounds:B(gate,Y,secondLand,p.secondRun-gate+2,3,1),accessNode:'second-landing'}]),{id:'upper-bypass',kind:p.variant>=2?'covered-circulation-cloister':'open-circulation-bypass',bounds:loop,accessNode:'loop-front'},{id:'upper-logistics-transfer',kind:'covered-dual-portal-logistics-transfer',bounds:transfer,accessNode:'transfer-entry'},...(court?[{id:'upper-command-court',kind:'covered-dual-portal-command-court',bounds:court,accessNode:'court-entry'}]:[])],navigation:{entry:'south',nodes,edges},features:[{name:'through gateway',position:[gate,2,0],assetRef:p.floor},{name:'stair access',position:[run,2,start],assetRef:'pack1:008'},{name:'supply cache',position:[gate+gateWidth+7,2,land+1],assetRef:'pack4:057'},{name:'future movable gate',position:[gate,2,d-1],assetRef:null,unresolvedDependency:'Gate actuator and guard staffing are not implemented'}],architecture:{kind:p.title,physicalGateway:true,stairSteps:steps,roofStyle:p.roof,creatorApproved:false,worldPlaced:false,perCellYawResolved:false},dependencies:['pack1:008','pack4:057','actual stair and gate collision qualification pending'],implementation:'THEORETICAL_MASTER_GATEHOUSE_SOURCE_ONLY'};
 validateBlueprint(bp,ASSET_CATALOG);return bp;
}
export function getMasterSession47Gatehouses(){return MASTER_GATEHOUSE_PLANS.map(build);}
