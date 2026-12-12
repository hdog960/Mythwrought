import {BLOCK,worldKey} from '../voxel.mjs';
import {ENVIRONMENT_GROUND as rock} from '../environment-ground.mjs';
import {runtimeSectionForY,PHYSICAL_MAX_Y} from '../world-height.mjs';
import {createUpperNaturalRegistry} from '../world-height-natural-contract.mjs';
import {openFrontierArchipelago} from './frontier-archipelago.mjs';
import {supplementalArchipelagoStructures} from './frontier-extra-structures.mjs';
import {expandedArchipelagoStructures} from './frontier-expanded-structures.mjs';
import {upperArchipelagoStructures} from './frontier-upper-structures.mjs';
import {finalArchipelagoStructures} from './frontier-final-structures.mjs';

const bedrock=new Set([BLOCK.GRASS,BLOCK.DEEPSTONE,rock.gneiss,rock.slate,rock.scree]);
const footings=Object.freeze({'#':2,P:3,U:5,'!':1,'1':1,'2':2,'3':3,w:1});
const rise=kind=>kind==='1'||kind==='w'?1:kind==='2'?2:kind==='3'?3:0;
const marker=(kind,x,z)=>kind==='E'?'E':kind==='W'||kind==='w'?'W':x+','+z;
function blueprint(id,classification,family,layout,island,rows,walk,inscription,side='east'){
  return Object.freeze({
    id,classification,family,layout,island,side,rows:Object.freeze(rows),
    walk:Object.freeze(walk.map(Object.freeze)),inscription
  });
}

export const archipelagoStructures=Object.freeze([
  blueprint('fallen-beam-court','ancient-ruin','Windfold Cutstone','windfold-chain','windfold-headland',
    ['##P..##','..b#.P.','E.W....','....##.','P###..P'],[[2,2],[2,3],[0,3],[0,2]],
    'A low lintel remembers the line of a longer hall. Follow the surface marks through the open court.'),
  blueprint('sheltered-rung-chapel','temple-sanctuary','Cloudwell Rungwork','cloudwell-ring','cloudwell-crown',
    ['.P...P.','.b.!...','Ebb.W.P','.b.!...','.P...P.'],[[4,2],[4,1],[2,1],[2,2],[0,2]],
    'Set the small wind cup on the middle rung. A quiet cup marked the hour for crossing.'),
  blueprint('east-sight-platform','tower-observatory','Skyroot Lens Stone','skyroot-fork','skyroot-north-steps',
    ['P..U.U.','...b.b.','E.1221W','....!..','.P.#..P'],[[6,2],[0,2]],
    'Read the eastern notch from the raised tread. The lower bench is a rest for the storage cover.'),
  blueprint('lee-rampart','defensive-military','Obsidian Border Work','obsidian-steps','steps-apex',
    ['P####..','#..P...','E..W...','..#..P.','..P####'],[[3,2],[3,3],[4,3],[4,2],[0,2]],
    'The opposing walls leave a leeward way around the guard pin.'),
  blueprint('hearth-overlook','abandoned-habitation','Twin Harbors Hearth Stone','twin-harbors','harbors-open-road',
    ['##P.###','..b#..P','E.....W','#1..#!.','P##.##P'],[[6,2],[1,2],[1,3],[1,2],[0,2]],
    'Two sleeping bays share the hearth recess. The vessel seat faces away from the exposed edge.'),
  blueprint('gantry-yard','industrial-processing','Cradle Pin Joints','cradle-run','cradle-outwash',
    ['U...U.P','b...b..','E11.W..','.!##.!.','P#..P#P'],[[4,2],[4,3],[4,2],[0,2]],
    'The low stones held separable bins. Hoist loads over the tread and keep the return lane clear.'),
  blueprint('return-signal-crossover','bridge-infrastructure','Compass Signal Stone','broken-compass','compass-east-wall',
    ['P..P..P','b..b..b','E11221W','b..b..b','P..P..P'],[[6,2],[0,2]],
    'Cross the supported tread to read the last return mark. The pins mark the same signal in both directions.'),
  blueprint('halflight-cairns','monument-ceremonial','Lantern Basin Stones','lantern-confluence','lantern-basin',
    ['..U....','.!..!P.','E..W...','.!....!','..P..U.'],[[3,2],[3,3],[4,3],[4,2],[0,2]],
    'Gather between the tall stones when the basin first enters shadow. The lowest stones mark the gathering edge.'),
  blueprint('dry-survey-rack','specialized-exploration','Sound Storage Piers','lattice-sound','sound-bastion',
    ['PP..P..','bb..b!.','E..W...','bb..b!.','PP..P..'],[[3,2],[3,1],[2,1],[2,2],[0,2]],
    'Hang damp cloth over the low rails. Leave one space open so following surveyors can inspect the marks.'),
  blueprint('long-call-yard','ancient-ruin','Oldstone Signal Ashlar','oldstone-signal','signal-wind-tail',
    ['##...##','P..!..P','E..W...','...#...','##P.P##'],[[3,2],[5,2],[5,3],[4,3],[4,2],[0,2]],
    'Both signal lines end at this low court. The disused sockets carried separate cords.'),
  blueprint('whiteglass-loomhouse','ancient-ruin','Sound Storage Piers','whiteglass-loom','loom-east-eye',
    ['P#.#..P','b..#.bP','E.1.W..','..##...','P.##..P'],[[4,2],[4,3],[6,3],[6,2],[0,2]],
    'A gap in the wall held the counterweight. Thread still marks the smoother of the two sill beds.'),
  blueprint('broken-shutter-house','ancient-ruin','Windfold Cutstone','lattice-sound','lattice-breakwater',
    ['..P.##.','..bb.P.','E..W...','##..##.','P.....P'],[[3,2],[3,3],[2,3],[2,2],[0,2]],
    'A beam once supported a shutter across both reaches. The shorter panel was removed first.'),
  blueprint('double-court-refuge','temple-sanctuary','Lockwater Masonry','lockwater-courts','locks-second-court',
    ['.P...P.','.b!....','E..W...','...!.b.','.P...P.'],[[3,2],[3,1],[4,1],[4,2],[4,3],[2,3],[2,2],[0,2]],
    'A cup in each court marked the two safe ways down. Leave the lower one facing the mouth.'),
  blueprint('keel-shadow-stand','tower-observatory','Keel Observatory Blocks','keel-channel','keel-eastern-tip',
    ['..U.U..','..b.b..','E11W11.','..#....','P..P..P'],[[3,2],[5,2],[5,3],[4,3],[4,2],[0,2]],
    'Mark the shadow with the two raised sills. The rear pins record the difference.'),
  blueprint('outer-watch-works','defensive-military','Obsidian Border Work','storm-outworks','storm-east-face',
    ['P#....P','.#.##..','E...W..','.P.###.','...####'],[[4,2],[6,2],[6,1],[5,1],[5,2],[0,2]],
    'The inner wall hides the watch lane. Move behind the gap before reading the signal.'),
  blueprint('bendlow-lodgings','abandoned-habitation','Twin Harbors Hearth Stone','highwater-bend','highwater-shelter',
    ['##P.##P','..b....','E..W...','#.11..#','P#...##'],[[3,2],[3,3],[2,3],[2,2],[0,2]],
    'The raised seats kept boots dry while water drained into the outer bowl.'),
  blueprint('tidebreak-sorting-floor','industrial-processing','Cradle Pin Joints','tidebreak','tidebreak-outer-bowl',
    ['..U..U.','..b..b.','E..W...','.1##.1.','P.....P'],[[3,2],[5,2],[5,3],[5,2],[0,2]],
    'The stones divide coarse and fine loads. Haul filled trays out through the lane between the braces.'),
  blueprint('haregate-rest-tread','bridge-infrastructure','Compass Signal Stone','haregate-circuit','haregate-east-shoulder',
    ['P....P.','b.....!','E11W11.','....b..','....P.P'],[[3,2],[5,2],[5,3],[5,2],[0,2]],
    'Rest off the marked line before taking the return crossing. Leave the lamp shelf clear.'),
  blueprint('three-vanes-marker','monument-ceremonial','Lantern Basin Stones','weather-vane-field','vane-east-tail',
    ['P..U..P','...b...','E...W..','..!..!.','..UP...'],[[4,2],[4,3],[3,3],[3,2],[0,2]],
    'The taller vane remembers the surveyors who still face the open side at dawn.'),
  blueprint('sundial-probe-recess','specialized-exploration','Skyroot Lens Stone','sundial-reach','sundial-last-glow',
    ['.PP...P','.bb##..','E..W...','..1..!.','P.....P'],[[3,2],[2,2],[2,3],[2,2],[0,2]],
    'Store the probe against the notch. Its tip should clear the raised stone when the cover is closed.'),
  blueprint('open-crown-storm-rest','specialized-exploration','Cloudwell Rungwork','three-sills','sills-open-crown',
    ['....P.P','...!!..','E..1W..','..b..!.','..PP...'],[[4,2],[4,3],[3,3],[3,2],[0,2]],
    'Wait under the short brace when the high signal disappears. The lower tread remains open.'),
  ...supplementalArchipelagoStructures(blueprint),
  ...expandedArchipelagoStructures(blueprint),
  ...upperArchipelagoStructures(blueprint),
  ...finalArchipelagoStructures(blueprint)
]);

function specFor(id){
  const spec=archipelagoStructures.find(row=>row.id===id);
  if(!spec)throw Error('Unknown Frontier structure');
  return spec;
}

function supportedMasonry(source,cells){
  const supported=[],pending=new Map(cells);
  for(const [key,[x,y,z]] of cells)
    if(bedrock.has(source.get(x,y-1,z))){
      pending.delete(key);
      supported.push([x,y,z]);
    }
  for(const [x,y,z] of supported)
    for(const [dx,dy,dz] of [[-1,0,0],[1,0,0],[0,-1,0],[0,1,0],[0,0,-1],[0,0,1]]){
      const key=worldKey(x+dx,y+dy,z+dz);
      if(pending.has(key)){
        supported.push(pending.get(key));
        pending.delete(key);
      }
    }
  return pending.size===0;
}

function fitStructure(source,spec,worldAt,deck,entryRow){
  const footprint=new Map(),cells=new Map();
  function put(x,y,z,block){
    if(y>PHYSICAL_MAX_Y||source.get(x,y,z)!==BLOCK.AIR)return false;
    cells.set(worldKey(x,y,z),Object.freeze([x,y,z,block]));
    return true;
  }
  let signature=null;
  for(const [dz,row] of spec.rows.entries())for(let dx=0;dx<row.length;dx++){
    const kind=row[dx];
    if(kind===' ')continue;
    const [x,z]=worldAt(dx,dz);
    let footing=deck;
    while(footing>deck-2&&source.get(x,footing,z)===BLOCK.AIR)footing--;
    if(!bedrock.has(source.get(x,footing,z))||!bedrock.has(source.get(x,footing-1,z))||
       source.get(x,deck+1,z)!==BLOCK.AIR||source.get(x,deck+2,z)!==BLOCK.AIR)return null;
    for(let y=footing+1;y<=deck;y++)if(!put(x,y,z,rock.slate))return null;
    for(let y=1;y<=(footings[kind]??0);y++)
      if(!put(x,deck+y,z,y===1?rock.gneiss:rock.slate))return null;
    if(kind==='b'&&!put(x,deck+3,z,rock.gneiss))return null;
    if(!signature&&(kind==='U'||kind==='P')){
      signature=Object.freeze([x,deck+footings[kind],z]);
    }
    footprint.set(marker(kind,dx,dz),Object.freeze([x,deck+1+rise(kind),z]));
  }
  if(!signature||!supportedMasonry(source,cells))return null;
  const [,entryY]=footprint.get('E'),[entryX,entryZ]=worldAt(-1,entryRow);
  const approach=Object.freeze([entryX,entryY,entryZ]);
  if(!bedrock.has(source.get(entryX,entryY-1,entryZ))||
     source.get(entryX,entryY,entryZ)!==BLOCK.AIR||
     source.get(entryX,entryY+1,entryZ)!==BLOCK.AIR)return null;
  const get=(x,y,z)=>cells.get(worldKey(x,y,z))?.[3]??source.get(x,y,z);
  const walk=spec.walk.map(([dx,dz])=>{
    const kind=spec.rows[dz][dx];
    return footprint.get(marker(kind,dx,dz));
  });
  for(const [x,feet,z] of walk)
    if(get(x,feet-1,z)===BLOCK.AIR||get(x,feet,z)!==BLOCK.AIR||get(x,feet+1,z)!==BLOCK.AIR)return null;
  walk.push(approach);
  return Object.freeze({
    id:spec.id,classification:spec.classification,inscription:spec.inscription,
    point:footprint.get('W'),approach,walk:Object.freeze(walk),signature,cells:Object.freeze([...cells.values()])
  });
}

export function planArchipelagoStructure(source,id){
  const spec=specFor(id);
  const site=source.archipelago?.id===spec.layout&&source.archipelago.islands.find(item=>item.id===spec.island);
  if(!site)return null;
  const entryRow=spec.rows.findIndex(row=>row.startsWith('E'));
  for(const offset of [5,4,3,2,1]){
    const worldAt=(dx,dz)=>{
      const along=offset+dx,across=dz-entryRow;
      if(spec.side==='north')return [site.x+across,site.z-along];
      if(spec.side==='south')return [site.x-across,site.z+along];
      if(spec.side==='west')return [site.x-along,site.z-across];
      return [site.x+along,site.z+across];
    };
    const plan=fitStructure(source,spec,worldAt,site.floor,entryRow);
    if(plan)return plan;
  }
  return null;
}

export function openArchipelagoStructure(seed,natural,id,allowSite){
  const spec=specFor(id),prior=openFrontierArchipelago(seed,natural,spec.layout,allowSite);
  const structure=planArchipelagoStructure(prior,id),cells=new Map(),touched=new Map();
  for(const [x,y,z,block] of structure?.cells??[]){
    const chunk=Math.floor(x/16)+','+Math.floor(z/16);
    cells.set(worldKey(x,y,z),block);
    touched.set(chunk,(touched.get(chunk)??0)|1<<(runtimeSectionForY(y)-1));
  }
  const get=(x,y,z)=>cells.get(worldKey(x,y,z))??prior.get(x,y,z);
  function sectionMask(cx,cz,cachedOnly=false){
    const mask=prior.sectionMask(cx,cz,cachedOnly);
    return mask===undefined?undefined:mask|(touched.get(cx+','+cz)??0);
  }
  const generator='mythwrought-upper-veilreach-frontier-structure-'+id+'-v1';
  const sourceVersion='celestial-frontier-structure-'+id+'-v1';
  const registry=createUpperNaturalRegistry();
  registry.register(generator,sourceVersion,profile=>({
    ...profile,get,revision:()=>1,occupied(key){
      const [cx,cz,section]=key.slice(4).split(',').map(Number);
      return Boolean(sectionMask(cx,cz)&1<<section);
    }
  }));
  const source=registry.open({kind:'mythwrought-upper-source-profile',version:1,generator,sourceVersion,seed});
  return Object.freeze({...prior,...source,structure,sectionMask});
}

export function observeArchipelagoStructure(source,world,player,isResident){
  const structure=source.structure;
  if(!structure||!player?.onGround)return null;
  const [x,feet,z]=structure.point;
  if(Math.floor(player.x)!==x||Math.floor(player.z)!==z||Math.abs(player.feet-feet)>.025)return null;
  for(const point of [[x,feet-1,z],[x,feet,z],structure.signature]){
    const key=worldKey(...point);
    if(!isResident(...point)||world.get(...point)!==source.get(...point)||world.edits?.has(key)||
       world.getPack2State?.(...point)||world.pack3Runtime?.get?.(point)||
       world.manual14Layer?.get?.(point)||world.pack5Layer?.cell?.(point))return null;
  }
  return {id:structure.id,point:[...structure.point]};
}
