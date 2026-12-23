import {BLOCK} from '../voxel.mjs';
import {trapCatalog} from '../forgotten-depths/traps.mjs';

// Local bounds on one rock shelf. Floor geometry and adjacency are authored
// here. Gate, trap, puzzle and reward state belong to the Dungeon owner.
const rooms=Object.freeze([
  Object.freeze({id:'survey-vestibule',role:'entrance',bounds:Object.freeze([-2,6,2,8]),height:4}),
  Object.freeze({id:'counterweight-crossing',role:'trap',bounds:Object.freeze([-10,5,-6,9]),height:3}),
  Object.freeze({id:'lamp-workshop',role:'workshop',bounds:Object.freeze([6,5,10,9]),height:4}),
  Object.freeze({id:'draft-instruments',role:'puzzle',bounds:Object.freeze([-2,11,2,15]),height:4}),
  Object.freeze({id:'false-sounding',role:'secret',bounds:Object.freeze([-9,11,-6,14]),height:3,optional:true}),
  Object.freeze({id:'wind-refuge',role:'sanctuary',bounds:Object.freeze([6,11,8,14]),height:3})
]);

const passage=(id,a,b,bounds,kind='passage')=>Object.freeze({id,a,b,kind,bounds:Object.freeze(bounds)});
const edges=Object.freeze([
  passage('gallery-passage','survey-vestibule','counterweight-crossing',[-6,6,-2,8]),
  passage('workshop-passage','survey-vestibule','lamp-workshop',[2,6,6,8]),
  passage('instrument-passage','survey-vestibule','draft-instruments',[-1,8,1,11]),
  passage('concealed-stone','counterweight-crossing','false-sounding',[-9,9,-7,11],'hidden'),
  passage('refuge-passage','lamp-workshop','wind-refuge',[7,9,9,11]),
  passage('refuge-return','draft-instruments','wind-refuge',[2,11,6,13],'loop')
]);

export const NEEDLEWALK_VAULT_LAYOUT_VERSION='needlewalk-survey-vault-v1';

export function planNeedlewalkVault(source){
  const aerie=source.needlewalk;
  if(!aerie)return null;
  const {x,z,floor}=aerie,support=floor-5;
  const air=[];
  const seen=new Set();
  function clear(bounds,bed,height,requiresRoof){
    const [minX,minZ,maxX,maxZ]=bounds;
    for(let dx=minX;dx<=maxX;dx++)for(let dz=minZ;dz<=maxZ;dz++){
      const px=x+dx,pz=z+dz;
      if(source.get(px,bed,pz)===BLOCK.AIR||
         requiresRoof&&source.get(px,bed+height+1,pz)===BLOCK.AIR)return false;
      for(let y=bed+1;y<=bed+height;y++){
        if(source.get(px,y,pz)===BLOCK.AIR)continue;
        const key=px+','+y+','+pz;
        if(seen.has(key))continue;
        air.push(Object.freeze([px,y,pz]));
        seen.add(key);
      }
    }
    return true;
  }
  for(let i=1;i<=6;i++)
    if(!clear([-1,i,1,i],floor-i+1,4,i===6))return null;
  for(const room of rooms)if(!clear(room.bounds,support,room.height,true))return null;
  for(const edge of edges)if(!clear(edge.bounds,support,3,true))return null;
  const cell=(dx,dy,dz)=>Object.freeze([x+dx,support+dy,z+dz]);
  const panel=[];
  for(let dx=-9;dx<=-7;dx++)for(let dy=1;dy<=3;dy++)panel.push(cell(dx,dy,10));
  return Object.freeze({
    id:'veilreach:needlewalk-survey-vault',sourceVersion:NEEDLEWALK_VAULT_LAYOUT_VERSION,entrance:'survey-vestibule',
    rooms,edges,keys:Object.freeze([]),air:Object.freeze(air),
    hiddenDoor:cell(-8,1,10),hiddenPanel:Object.freeze(panel),
    trap:Object.freeze({
      id:'trap:counterweight-crossing',room:'counterweight-crossing',plate:cell(-8,1,7),
      effect:'The counterweight arms the floor spikes. The western ledge remains outside the mechanism.',
      bypass:Object.freeze([cell(-10,1,6),cell(-10,1,7),cell(-10,1,8)])
    }),
    puzzle:Object.freeze({
      id:'puzzle:wind-register',roomId:'draft-instruments',kind:'dial-alignment',
      stations:Object.freeze([
        Object.freeze({id:'lower',cell:cell(-1,1,13)}),
        Object.freeze({id:'sill',cell:cell(1,1,13)}),
        Object.freeze({id:'ridge',cell:cell(-1,1,14)}),
        Object.freeze({id:'shelter',cell:cell(1,1,14)})
      ]),
      target:Object.freeze([1,2,3,0]),
      clues:Object.freeze(['One notch at the lower launch','Two notches at the sill',
        'Three notches at the ridge','Leave the sheltered return dial at rest']),
      result:'Release the concealed gallery panel with the canonical puzzle and door receipts.'
    }),
    reward:Object.freeze({
      source:'false-sounding',item:'veilreach:artifact:surveyors-spirit-level',
      use:'Read a stable level reference when laying aerial steps.'
    })
  });
}

export function compileNeedlewalkTrap(plan,read){
  const {id,trap}=plan;
  const [x,feet,z]=trap.plate;
  const base={dungeonId:id,rooms:[{id:trap.room,role:'trap',x,y:feet-1,z}]};
  const [compiled]=trapCatalog(base,{gates:[],view:()=>({cell:(...point)=>read(...point)===BLOCK.AIR?2:1})});
  if(compiled.id!==trap.id||compiled.family!=='spike-floor')
    throw Error('Needlewalk plate must bind to the original spike-floor family');
  return compiled;
}
