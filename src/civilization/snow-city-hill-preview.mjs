import {BLOCK,collides,worldKey} from '../voxel.mjs';
import {isCandidateGeologyMaterial} from '../living-underworld/protected-entrance-envelope.mjs';
import {inspectTerrainPreparationCell,inspectSnowHillCutCell} from './terrain-preparation-protection.mjs';
import {generatedTreeClearanceView} from './prestige-generated-trees.mjs';
import {readSettlementPlotBearing,settlementCellProtected} from './site-discovery.mjs';
import {planPrestigeHillBrush} from './prestige-hill-brush.mjs';
import {prestigeBearingGapView} from './prestige-bearing-gap.mjs';

const protectedReasons=new Set(['reserved','generated-cave','authored-cave','underworld-route','district-feature',
 'legacy-landmark','settlement-protection','saved-edit','pack2-cell','pack2-state','authored-terrain','manual14-cell',
 'pack3-cell','pack5-cell','manual14-bearing','pack5-bearing','dungeon-construction']);

export function prepareSnowCityHill(world,site,shape,view,{padY,beforeSha256,reservedAt,current,clearedDetail,front}={}){
  const {origin,dimensions}=shape;
  if(!Number.isSafeInteger(padY)||typeof reservedAt!=='function'||typeof current!=='function'||current()!==true)return {ok:false,reason:'invalid-snow-hill'};
  const footprint={min:origin,max:origin.map((v,i)=>v+dimensions[i])},cuts=[];
  for(let z=footprint.min[1]-1;z<=footprint.max[1];z++)for(let x=footprint.min[0]-1;x<=footprint.max[0];x++){
    const bearing=readSettlementPlotBearing(view,x,z,'snow');
    if(!bearing||bearing.water)return {ok:false,reason:'hill-nonbearing-cut-column',at:[x,z]};
    if(bearing.topY-padY>5)return {ok:false,reason:'hill-cut-depth',at:[x,bearing.topY,z]};
    for(let y=bearing.topY;y>padY;y--){
      const c=inspectSnowHillCutCell(view,[x,y,z],{reservedAt});
      if(!c.ok||world.get(x,y,z)!==c.material)return {ok:false,reason:c.reason??'changed-hill-cut',at:c.at??[x,y,z]};
      cuts.push({at:[x,y,z],material:c.material});
    }
  }
  const cutView=generatedTreeClearanceView(view,cuts);
  const brush=planPrestigeHillBrush({
    scope:{site:site.id,seed:world.seed,generator:world.base.generationProfile.generator,beforeSha256},
    biome:'snow',footprint,padY,clearHeight:2,current,
    readCell(x,y,z){
      const id=cutView.get(x,y,z);
      if(id===76||cutView.getPack2State(x,y,z)?.id===76)return {kind:'water',id:76};
      const kind=reservedAt(x,y,z)||settlementCellProtected(cutView,x,y,z)?'protected':id===BLOCK.AIR?'empty':
        isCandidateGeologyMaterial(id)&&collides(cutView,x+.5,y+.99,z+.5)?'solid':'protected';
      return {id,kind};
    },
    inspectFill(x,y,z){
      if(world.get(x,y,z)!==BLOCK.AIR&&clearedDetail?.get(worldKey(x,y,z))!==world.get(x,y,z))return 'protected';
      const c=inspectTerrainPreparationCell(cutView,[x,y,z],'fill',{reservedAt});
      return c.ok?'clear':protectedReasons.has(c.reason)?'protected':'unverified';
    },
  });
  if(!brush.ok)return brush;
  const fills=brush.edits.map(({at,prior,state})=>({at,material:prior,fill:state.id}));
  const rise=prestigeBearingGapView(cutView,fills), tread=[];
  if(!front||!Array.isArray(front.at)||front.at.length!==3||!front.at.every(Number.isSafeInteger)||
    !['north','east','south','west'].includes(front.facing))return {ok:false,reason:'unproved-hill-entrance'};
  const [dx,dz]={north:[0,-1],east:[1,0],south:[0,1],west:[-1,0]}[front.facing];
  const [fx,feet,fz]=front.at;
  const options=[[[1,0],[2,0],[3,0],[4,0],[5,0]]];
  for(const side of [-1,1])options.push([[1,0],[2,0],[2,side],[3,side],[4,side]],
    [[1,0],[2,0],[2,side],[2,2*side],[3,2*side]]);
  for(const side of [-1,1])options.push([[1,0],[1,side],[2,side],[3,side],[4,side]],
    [[1,0],[1,side],[1,2*side],[2,2*side],[3,2*side]],[[1,0],[1,side],[1,2*side],[1,3*side],[2,3*side]]);
  let last;const rejects=[];
  for(const option of options){
    const approach=option.map(([along,side])=>[fx+along*dx+side*dz,fz+along*dz-side*dx]);
    const tread=[];
    let previous=feet;
    for(const [i,[x,z]] of approach.entries()){
      last={ok:false,reason:'reserved-hill-tread',at:[x,previous,z]};
      if(reservedAt(x,previous,z)!==false)break;
      const top=readSettlementPlotBearing(rise,x,z,'snow')?.topY;
      last={ok:false,reason:'unverified-hill-tread',at:[x,previous,z]};
      if(!Number.isSafeInteger(top))break;
      const inPad=x>=footprint.min[0]-1&&x<=footprint.max[0]&&z>=footprint.min[1]-1&&z<=footprint.max[1];
      const target=inPad?top:Math.max(top,previous-2);
      if(target+1-previous>1||target-top>10)break;
      const cells=[];
      for(let y=top+1;y<=target;y++){
        const at=[x,y,z],c=inspectTerrainPreparationCell(rise,at,'fill',{reservedAt});
        if(!c.ok||world.get(...at)!==BLOCK.AIR){last={ok:false,reason:c.reason??'foreign-hill-tread',at:c.at??at};break;}
        cells.push({at,material:BLOCK.AIR,fill:y===target?272:278});
      }
      if(cells.length!==target-top||rise.get(x,target+1,z)!==BLOCK.AIR||rise.get(x,target+2,z)!==BLOCK.AIR)break;
      tread.push(...cells);previous=Math.max(target+1,i<3?feet-i-1:-Infinity);
      if(i===4)return {ok:true,cuts,fills:[...fills,...tread],view:prestigeBearingGapView(rise,tread),approach};
    }
    rejects.push({approach,last});
  }
  return {...last,rejects};
}