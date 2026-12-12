import {BLOCK,worldKey} from '../voxel.mjs';
import {veilreachSeedRoll} from '../veilreach/generation.mjs';
import {archipelagoEcosystemFor,archipelagoSiteDistance,readArchipelagoEcosystem} from './frontier-ecosystems.mjs';
import {planArchipelagoFlora} from './frontier-archipelago-flora.mjs';

const inset=Object.freeze([.29,.59]),edge=Object.freeze([.60,.86]),middle=Object.freeze([.40,.74]);
function cover(slug,name,ecosystem,band,aspect,boxes,palette,naturalHistory){
  const salt=[...slug].reduce((hash,letter)=>Math.imul(hash,31)+letter.charCodeAt(0)|0,851);
  return Object.freeze({
    id:'veilreach:flora:'+slug,name,ecosystem:'veilreach:ecosystem:'+ecosystem,band,aspect,salt,solid:false,
    boxes:Object.freeze(boxes.map(Object.freeze)),palette:Object.freeze(palette.map(Object.freeze)),naturalHistory
  });
}

export const archipelagoGroundcover=Object.freeze([
  cover('cloud-bent-reed','Cloud-bent Reed','cloudveil-meadows',middle,'lee',
    [[.43,0,.40,.49,.51,.47],[.46,.43,.43,.61,.51,.49],[.59,.42,.43,.69,.49,.50],
      [.52,.35,.39,.56,.47,.45],[.46,.17,.45,.55,.23,.60]],[[.33,.55,.28],[.72,.67,.38]],
    'The bent stem lies over grasses on the protected shelf.'),
  cover('lark-nest-sorus','Lark Nest Sorus','cloudveil-meadows',inset,'open',
    [[.29,0,.31,.73,.07,.71],[.35,.06,.37,.67,.18,.68],[.40,.15,.40,.52,.27,.53],
      [.55,.12,.51,.64,.24,.61]],[[.42,.49,.30],[.65,.66,.42]],
    'Four rigid leaf folds cradle a dark cluster of spore pockets.'),
  cover('pale-rainleaf','Pale Rainleaf','cloudveil-meadows',edge,'windward',
    [[.50,0,.52,.56,.24,.56],[.21,.20,.36,.55,.25,.57],[.50,.22,.46,.81,.28,.66],
      [.42,.20,.26,.59,.24,.48]],[[.43,.60,.36],[.76,.85,.59]],
    'Its broad blades shed rain away from the original grassy edge.'),
  cover('saddle-buckle','Saddle Buckle','skyroot-highlands',inset,'lee',
    [[.31,0,.47,.69,.063,.57],[.30,.05,.46,.39,.20,.57],[.62,.05,.46,.71,.20,.57],
      [.34,.17,.46,.67,.23,.58],[.44,.21,.45,.54,.282,.60]],[[.28,.47,.36],[.59,.65,.45]],
    'Two rigid leaf arms close over the damp seam.'),
  cover('ridge-spoke-liverwort','Ridge Spoke Liverwort','skyroot-highlands',middle,'open',
    [[.41,0,.42,.59,.08,.61],[.15,0,.46,.43,.048,.54],[.57,0,.45,.85,.052,.53],
      [.45,0,.16,.54,.04,.44],[.44,0,.57,.55,.051,.86]],[[.29,.48,.34],[.54,.62,.38]],
    'A low disc sends four separate lobes across the upper soil.'),
  cover('three-hook-campion','Three-hook Campion','skyroot-highlands',edge,'windward',
    [[.48,0,.47,.53,.61,.53],[.44,.47,.22,.52,.52,.49],[.50,.51,.48,.74,.56,.55],
      [.42,.55,.49,.49,.62,.72],[.42,.53,.63,.48,.61,.72]],[[.45,.53,.32],[.73,.52,.61]],
    'Three small floral hooks face different directions on a braced stem.'),
  cover('bristle-ribbon','Bristle Ribbon','stormshard-peaks',inset,'open',
    [[.44,0,.49,.51,.62,.55],[.41,.18,.42,.54,.26,.56],[.44,.38,.36,.56,.44,.55],
      [.45,.53,.42,.57,.57,.71],[.46,.60,.49,.55,.70,.57]],[[.43,.44,.30],[.79,.71,.46]],
    'It keeps a stiff central stalk with several short ribbons around it.'),
  cover('saltwing-squill','Saltwing Squill','stormshard-peaks',middle,'lee',
    [[.35,0,.36,.65,.11,.67],[.46,.09,.47,.54,.65,.55],[.28,.39,.37,.49,.47,.56],
      [.53,.50,.45,.74,.57,.63],[.44,.62,.42,.57,.71,.62]],[[.35,.44,.35],[.82,.77,.57]],
    'Its rooted bulb stores moisture while two small wings shade the stalk.'),
  cover('whiteshear-crust','Whiteshear Crust','stormshard-peaks',edge,'windward',
    [[.07,0,.23,.42,.026,.38],[.35,0,.29,.81,.044,.44],[.24,0,.43,.56,.032,.55],
      [.49,.02,.37,.71,.072,.51],[.53,0,.64,.88,.035,.83]],[[.55,.56,.48],[.79,.80,.73]],
    'Lime-colored colonies spread across breaks on exposed ledges.'),
  cover('dustcup-succulent','Dustcup Succulent','sunspire-savannah',inset,'open',
    [[.32,0,.35,.68,.16,.67],[.28,.14,.33,.39,.32,.63],[.62,.14,.34,.73,.32,.65],
      [.38,.14,.27,.61,.29,.39],[.39,.14,.60,.61,.25,.72]],[[.51,.56,.32],[.69,.67,.38]],
    'Four fleshy sides surround the cup near the lower fan.'),
  cover('red-awn-tuft','Red Awn Tuft','sunspire-savannah',middle,'windward',
    [[.38,0,.40,.63,.09,.63],[.42,.07,.41,.46,.48,.45],[.60,.07,.55,.64,.64,.59],
      [.48,.05,.61,.52,.42,.66],[.57,.35,.52,.68,.55,.59]],[[.58,.45,.24],[.84,.48,.33]],
    'The tall red awn bends before the lower culms.'),
  cover('pebbled-sunroot','Pebbled Sunroot','sunspire-savannah',edge,'lee',
    [[.25,0,.38,.56,.085,.63],[.51,0,.41,.79,.13,.66],[.39,.061,.36,.58,.21,.55],
      [.50,.16,.49,.63,.25,.70]],[[.49,.53,.32],[.67,.68,.44]],
    'Its uneven root cushions trap pebbles between two raised clusters.'),
  cover('night-fold-saxifrage','Night-fold Saxifrage','moonmist-forests',inset,'lee',
    [[.43,0,.44,.54,.44,.56],[.33,.29,.41,.46,.39,.58],[.51,.30,.44,.66,.41,.60],
      [.38,.37,.45,.60,.46,.55],[.44,.43,.42,.54,.58,.59]],[[.34,.54,.44],[.64,.63,.77]],
    'The rounded night bud is held above two blunt stem leaves.'),
  cover('mist-ladder-fern','Mist Ladder Fern','moonmist-forests',middle,'open',
    [[.46,0,.51,.51,.52,.56],[.34,.13,.41,.62,.18,.54],[.38,.23,.51,.65,.28,.66],
      [.34,.34,.44,.58,.40,.55],[.43,.45,.49,.57,.50,.67]],[[.27,.50,.36],[.55,.72,.45]],
    'The paired leaflets alternate above and below the stem plane.'),
  cover('lantern-spore-fans','Lantern Spore Fans','moonmist-forests',edge,'windward',
    [[.31,0,.48,.37,.23,.54],[.57,0,.43,.63,.32,.48],[.19,.17,.35,.46,.24,.65],
      [.51,.24,.28,.76,.35,.55],[.58,.32,.37,.70,.40,.47]],[[.49,.45,.34],[.78,.70,.43]],
    'Two lateral fan caps spread from separate rooted stalks.'),
  cover('glass-thumb-sedge','Glass Thumb Sedge','crystalwind-gardens',inset,'open',
    [[.43,0,.39,.56,.08,.63],[.46,.06,.42,.51,.51,.47],[.43,.44,.39,.56,.59,.55],
      [.56,.09,.55,.62,.30,.62],[.52,.27,.50,.68,.35,.63]],[[.41,.61,.55],[.60,.80,.69]],
    'A rounded stiff crown and a lower thumb project from one basal leaf cluster.'),
  cover('silver-lap-creeper','Silver Lap Creeper','crystalwind-gardens',middle,'lee',
    [[.22,0,.22,.45,.075,.41],[.37,.02,.35,.52,.10,.62],[.48,.06,.55,.79,.12,.68],
      [.66,.08,.46,.79,.16,.60],[.68,.12,.54,.83,.20,.65]],[[.47,.60,.56],[.74,.82,.73]],
    'Its overlapping stems follow a displaced line across the rock.'),
  cover('prill-snowbell','Prill Snowbell','crystalwind-gardens',edge,'windward',
    [[.49,0,.52,.55,.56,.58],[.49,.49,.52,.70,.55,.61],[.63,.39,.46,.74,.53,.68],
      [.60,.36,.43,.77,.43,.72],[.43,.20,.38,.55,.27,.55]],[[.37,.60,.51],[.77,.81,.77]],
    'The single hanging bell avoids the hardest wind just below its hooked stem.'),
  cover('ember-spoke-lichen','Ember Spoke Lichen','emberdrift-wastes',inset,'windward',
    [[.40,0,.39,.62,.045,.64],[.48,0,.11,.56,.038,.44],[.44,0,.58,.53,.034,.90],
      [.09,0,.47,.45,.037,.54],[.57,0,.52,.87,.065,.61]],[[.54,.40,.28],[.76,.54,.33]],
    'A radial colony throws one thickened spoke into the lee.'),
  cover('scoria-candlewort','Scoria Candlewort','emberdrift-wastes',middle,'open',
    [[.47,0,.45,.54,.64,.53],[.40,.44,.40,.61,.55,.60],[.45,.56,.44,.56,.72,.58],
      [.39,.25,.44,.48,.34,.67],[.52,.19,.29,.63,.26,.48]],[[.43,.47,.25],[.91,.57,.28]],
    'Two successive bracts enclose the rounded flowering tip.'),
  cover('cinder-rake','Cinder Rake','emberdrift-wastes',edge,'lee',
    [[.36,0,.44,.68,.072,.56],[.39,.06,.44,.43,.29,.51],[.51,.07,.44,.56,.36,.51],
      [.63,.07,.44,.69,.30,.51],[.37,.25,.42,.71,.31,.56]],[[.43,.38,.28],[.70,.52,.35]],
    'Three rigid teeth rise from one broad soil-holding root.'),
  cover('rime-fork-moss','Rime Fork Moss','frostcrown-isles',inset,'open',
    [[.47,0,.25,.55,.09,.75],[.31,0,.54,.51,.072,.69],[.52,0,.59,.76,.084,.72],
      [.25,.04,.59,.38,.115,.73],[.71,.05,.64,.83,.121,.78]],[[.45,.58,.55],[.79,.82,.70]],
    'Two raised tips mark the ends of the central winter runner.'),
  cover('cold-sill-burr','Cold Sill Burr','frostcrown-isles',edge,'lee',
    [[.41,0,.43,.60,.13,.57],[.48,.10,.47,.54,.47,.54],[.38,.38,.39,.66,.51,.64],
      [.43,.47,.43,.59,.62,.60],[.33,.42,.48,.69,.47,.58]],[[.43,.50,.45],[.71,.71,.59]],
    'The rough seed case traps frost while the stem stays sheltered.'),
  cover('hollow-plate-moss','Hollow Plate Moss','hollowstone-expanse',inset,'lee',
    [[.16,0,.34,.41,.052,.61],[.36,0,.38,.61,.067,.68],[.56,.015,.44,.78,.103,.73],
      [.69,.078,.57,.81,.159,.71]],[[.29,.50,.41],[.52,.63,.55]],
    'Low ascending plates hug the rock rather than spreading a level sheet.'),
  cover('rib-eye-fungus','Rib Eye Fungus','hollowstone-expanse',edge,'open',
    [[.48,0,.45,.55,.34,.54],[.26,.26,.27,.75,.36,.72],[.34,.35,.33,.67,.44,.67],
      [.44,.43,.43,.57,.47,.58]],[[.39,.39,.30],[.68,.60,.43]],
    'A pale-centered cap lifts over a narrow rooted shadow.'),
  cover('crown-pavement-rose','Crown Pavement Rose','ancient-crownlands',inset,'open',
    [[.23,0,.34,.74,.09,.61],[.38,0,.23,.59,.10,.76],[.34,.07,.34,.65,.20,.66],
      [.40,.18,.40,.59,.29,.62]],[[.42,.52,.34],[.67,.65,.51]],
    'A stepped rosette spreads over cracks between old plateau stones.'),
  cover('pillar-smoke-vine','Pillar Smoke Vine','ancient-crownlands',edge,'lee',
    [[.22,0,.37,.43,.08,.56],[.35,.03,.47,.55,.12,.67],[.48,.09,.61,.69,.20,.71],
      [.63,.16,.60,.75,.34,.69],[.65,.29,.55,.80,.37,.75]],[[.34,.47,.44],[.54,.68,.58]],
    'The creeping stem rises to an upright growth tip against sheltered rock.'),
  cover('seep-paddlewort','Seep Paddlewort','verdant-cascades',inset,'lee',
    [[.49,0,.50,.55,.48,.56],[.31,.30,.34,.53,.39,.59],[.22,.35,.30,.35,.44,.64],
      [.52,.18,.52,.68,.27,.70],[.60,.20,.61,.78,.28,.77]],[[.31,.58,.40],[.56,.74,.59]],
    'The lower and upper paddles point along opposing seep channels.'),
  cover('drip-tip-moss','Drip-tip Moss','verdant-cascades',edge,'open',
    [[.18,0,.24,.60,.055,.49],[.49,.017,.43,.82,.081,.61],[.72,.04,.57,.85,.14,.73],
      [.76,.11,.63,.83,.212,.70]],[[.32,.55,.46],[.49,.68,.59]],
    'One long tip points out from a low damp mat.'),
  cover('bowl-moonleaf','Bowl Moonleaf','astral-bloom-sanctuaries',inset,'lee',
    [[.45,0,.53,.51,.33,.59],[.23,.19,.40,.51,.27,.67],[.48,.22,.33,.74,.29,.55],
      [.64,.22,.50,.79,.27,.66],[.34,.23,.61,.53,.30,.73]],[[.39,.57,.48],[.73,.75,.62]],
    'The broad leaves enclose an off-center gap around the rooted stem.'),
  cover('ringdust-bract','Ringdust Bract','astral-bloom-sanctuaries',edge,'windward',
    [[.46,0,.47,.53,.48,.55],[.25,.30,.42,.56,.38,.61],[.47,.39,.31,.78,.47,.47],
      [.43,.42,.50,.64,.53,.75],[.42,.46,.38,.59,.57,.58]],[[.45,.48,.47],[.68,.64,.79]],
    'Alternating bracts hold a central dust cup above the windy ring.')
]);

const speciesByEcosystem=new Map();
for(const kind of archipelagoGroundcover){
  if(!speciesByEcosystem.has(kind.ecosystem))speciesByEcosystem.set(kind.ecosystem,[]);
  speciesByEcosystem.get(kind.ecosystem).push(kind);
}

function eligible(source,island,plant,x,z){
  const distance=archipelagoSiteDistance(island,x,z),[inner,outer]=plant.band;
  const dx=x-island.x,dz=z-island.z;
  if(distance<inner||distance>outer||Math.min(Math.abs(dx),Math.abs(dz))<3||
     plant.aspect==='lee'&&dx>1||plant.aspect==='windward'&&dz>1)return false;
  return veilreachSeedRoll(source.profile.seed,x,z,plant.salt)<.29;
}

export function sampleArchipelagoGroundcover(source,x,y,z){
  const profile=readArchipelagoEcosystem(source,x,y,z);
  if(!profile)return null;
  const island=source.archipelago.islands.find(row=>archipelagoSiteDistance(row,x,z)<=1);
  return speciesByEcosystem.get(profile.id)?.find(plant=>eligible(source,island,plant,x,z))??null;
}

export function planArchipelagoGroundcover(source,flora=planArchipelagoFlora(source)){
  const rows=[],occupied=new Set(flora.map(row=>worldKey(...row.cell)));
  for(const island of source.archipelago?.islands??[]){
    const habitat=archipelagoEcosystemFor(island);
    for(const plant of speciesByEcosystem.get(habitat?.id)??[]){
      const [,outer]=plant.band,choices=[];
      for(let x=island.x-Math.floor(island.radius*outer);x<=island.x+island.radius*outer;x++)
        for(let z=island.z-Math.floor(island.radiusZ*outer);z<=island.z+island.radiusZ*outer;z++)
          if(eligible(source,island,plant,x,z))choices.push([x,z,veilreachSeedRoll(source.profile.seed,x,z,plant.salt+3)]);
      choices.sort((a,b)=>a[2]-b[2]);
      let planted=0;
      for(const [x,z] of choices){
        let y=island.floor+35;
        while(y>island.floor+1&&source.get(x,y-1,z)===BLOCK.AIR)y--;
        const key=worldKey(x,y,z);
        if(occupied.has(key)||sampleArchipelagoGroundcover(source,x,y,z)!==plant)continue;
        rows.push(Object.freeze({plant,cell:Object.freeze([x,y,z])}));
        occupied.add(key);
        if(++planted===4)break;
      }
    }
  }
  return Object.freeze(rows);
}
