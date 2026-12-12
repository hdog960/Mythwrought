import {BLOCK,worldKey} from '../voxel.mjs';
import {SKY_DAY_MS} from '../world-clock.mjs';
import {veilreachSeedRoll} from '../veilreach/generation.mjs';
import {defineFrontierPlant} from './frontier-flora.mjs';
import {archipelagoEcosystemFor,archipelagoSiteDistance,readArchipelagoEcosystem} from './frontier-ecosystems.mjs';

function plant(slug,name,ecosystem,rare,band,boxes,palette,renewDays,use){
  const harvest={resource:slug,renewAfter:renewDays*SKY_DAY_MS,use};
  return Object.freeze({
    ...defineFrontierPlant(slug,name,boxes,palette,harvest),
    ecosystem:'veilreach:ecosystem:'+ecosystem,rare,band:Object.freeze(band)
  });
}

export const archipelagoFlora=Object.freeze([
  plant('rill-lace','Rill Lace','cloudveil-meadows',false,[.27,.60],
    [[.47,0,.44,.52,.29,.51],[.14,.12,.41,.48,.16,.54],[.5,.19,.43,.84,.23,.53],
      [.43,.22,.19,.55,.26,.48],[.45,.25,.48,.53,.30,.74]],[[.24,.52,.27],[.58,.78,.42]],2,
    'Twist the flexible runners into a wick which pulls oil through damp cloth.'),
  plant('milkcup-clover','Milkcup Clover','cloudveil-meadows',true,[.68,.89],
    [[.22,0,.33,.26,.22,.37],[.64,0,.58,.68,.32,.62],[.13,.20,.24,.37,.25,.47],
      [.53,.29,.45,.80,.34,.72],[.62,.34,.56,.72,.40,.66]],[[.33,.52,.26],[.86,.83,.65]],4,
    'Render the pale sap into an adhesive for survey-paper hinges.'),
  plant('ridge-hook-sedge','Ridge-hook Sedge','skyroot-highlands',false,[.28,.59],
    [[.45,0,.47,.52,.51,.54],[.47,.38,.5,.74,.43,.59],[.68,.26,.53,.77,.42,.61],
      [.22,.09,.44,.46,.16,.54],[.19,.10,.39,.26,.25,.49]],[[.39,.53,.22],[.70,.71,.36]],2,
    'Bind a flexible fastening that can be pulled tight in a gust.'),
  plant('ridgeglass-moss','Ridgeglass Moss','skyroot-highlands',true,[.66,.87],
    [[.11,0,.32,.43,.045,.60],[.38,0,.39,.77,.063,.66],[.51,.04,.51,.62,.18,.62],
      [.20,.03,.37,.27,.11,.45]],[[.27,.49,.32],[.68,.82,.68]],4,
    'Rub the grained moss onto polished glass to reveal worn etching.'),
  plant('leeward-needlegrass','Leeward Needlegrass','stormshard-peaks',false,[.33,.62],
    [[.46,0,.46,.55,.10,.55],[.37,.06,.42,.40,.60,.46],[.49,.10,.50,.53,.75,.54],
      [.57,.07,.57,.60,.56,.61],[.64,.05,.46,.67,.39,.50]],[[.36,.38,.26],[.67,.61,.36]],2,
    'Use the stiff culms to splint a frayed wind vane.'),
  plant('storm-clasp','Storm Clasp','stormshard-peaks',true,[.71,.92],
    [[.34,0,.47,.65,.07,.58],[.30,.05,.46,.39,.30,.57],[.62,.06,.48,.71,.26,.58],
      [.38,.26,.46,.59,.32,.55],[.47,.30,.46,.57,.39,.61]],[[.41,.41,.29],[.81,.53,.34]],4,
    'Soften the hooked burs into a removable grip for climbing gloves.'),
  plant('sill-hemp','Sill Hemp','sunspire-savannah',false,[.30,.57],
    [[.46,0,.47,.53,.69,.53],[.27,.25,.38,.71,.32,.58],[.36,.40,.23,.61,.46,.74],
      [.39,.56,.36,.58,.61,.66],[.45,.67,.45,.55,.75,.55]],[[.49,.54,.25],[.71,.63,.38]],2,
    'Separate bast threads for durable trail lashings.'),
  plant('sun-drum-poppy','Sun-drum Poppy','sunspire-savannah',true,[.64,.86],
    [[.51,0,.52,.55,.54,.56],[.40,.37,.49,.55,.42,.53],[.44,.50,.43,.64,.58,.63],
      [.47,.56,.46,.61,.66,.60],[.44,.61,.43,.64,.66,.63]],[[.50,.43,.23],[.91,.52,.23]],4,
    'Powder the dry rind into a warm ochre which marks exposed stone.'),
  plant('crescent-dusk-fern','Crescent Dusk Fern','moonmist-forests',false,[.26,.56],
    [[.43,0,.49,.50,.33,.56],[.38,.25,.24,.52,.31,.54],[.22,.30,.20,.48,.35,.30],
      [.24,.34,.13,.34,.41,.25],[.43,.24,.55,.76,.28,.66]],[[.25,.46,.38],[.47,.67,.55]],2,
    'Extract a dark green suspension for archival ink.'),
  plant('slitbell-violet','Slitbell Violet','moonmist-forests',true,[.64,.84],
    [[.34,0,.34,.38,.38,.38],[.57,0,.58,.61,.50,.62],[.29,.34,.28,.43,.42,.46],
      [.52,.44,.54,.58,.55,.66],[.61,.43,.54,.68,.55,.66]],[[.28,.44,.37],[.62,.45,.74]],4,
    'Blend the slit petals into a blue dye that stays readable at dusk.'),
  plant('facetwort','Facetwort','crystalwind-gardens',false,[.27,.58],
    [[.29,0,.34,.43,.21,.48],[.48,0,.50,.63,.34,.64],[.39,0,.60,.50,.17,.72],
      [.21,.04,.41,.34,.09,.58],[.46,.29,.48,.65,.36,.67]],[[.31,.58,.54],[.56,.79,.73]],2,
    'Pack the fleshy leaves around lapidary samples to prevent chipping.'),
  plant('prism-fringe','Prism Fringe','crystalwind-gardens',true,[.65,.86],
    [[.39,0,.4,.64,.08,.64],[.42,.06,.41,.46,.48,.46],[.53,.08,.53,.57,.63,.57],
      [.61,.08,.60,.65,.40,.64],[.47,.18,.44,.59,.25,.58]],[[.40,.53,.60],[.68,.74,.88]],5,
    'Sort the hard stems into graduated fibers for an optical sight.'),
  plant('ember-tail-reed','Ember-tail Reed','emberdrift-wastes',false,[.30,.59],
    [[.45,0,.52,.49,.70,.56],[.53,0,.44,.58,.54,.48],[.42,.52,.50,.51,.71,.58],
      [.51,.39,.41,.61,.56,.51],[.44,.22,.56,.58,.27,.62]],[[.48,.39,.27],[.83,.47,.28]],2,
    'Braid the dense tails into starter tinder for a covered lamp.'),
  plant('rust-lantern-rosette','Rust Lantern Rosette','emberdrift-wastes',true,[.68,.88],
    [[.25,0,.39,.73,.09,.60],[.39,0,.22,.60,.08,.76],[.41,.07,.41,.60,.21,.60],
      [.45,.18,.45,.56,.41,.56],[.40,.32,.40,.61,.42,.61]],[[.41,.29,.22],[.78,.45,.25]],4,
    'Collect the orange dust for a high-contrast mineral specimen tag.'),
  plant('sleet-tassel','Sleet Tassel','frostcrown-isles',false,[.31,.62],
    [[.44,0,.46,.48,.51,.50],[.54,0,.57,.58,.63,.61],[.42,.35,.43,.50,.53,.52],
      [.53,.45,.54,.61,.66,.64],[.35,.13,.45,.45,.18,.54]],[[.40,.52,.48],[.70,.78,.70]],3,
    'Felt the fine tassels into an insulating lining.'),
  plant('white-lip-lichen','White-lip Lichen','frostcrown-isles',true,[.68,.88],
    [[.13,0,.30,.56,.05,.45],[.43,0,.41,.78,.04,.70],[.19,.03,.28,.43,.09,.36],
      [.56,.02,.64,.85,.08,.73],[.61,0,.24,.76,.035,.36]],[[.51,.59,.57],[.81,.83,.78]],5,
    'Use the pale paste to coat instrument marks for low light.'),
  plant('arch-runner','Arch Runner','hollowstone-expanse',false,[.29,.58],
    [[.34,0,.32,.42,.11,.43],[.38,.07,.34,.67,.10,.42],[.63,.09,.35,.71,.16,.56],
      [.66,.12,.52,.81,.17,.60],[.55,.10,.18,.68,.15,.36]],[[.31,.47,.28],[.52,.66,.37]],2,
    'Tie short support stitches where a broad cord would catch.'),
  plant('echo-filigree','Echo Filigree','hollowstone-expanse',true,[.66,.87],
    [[.46,0,.43,.54,.51,.51],[.32,.18,.41,.67,.22,.53],[.31,.20,.40,.36,.43,.48],
      [.62,.20,.46,.69,.37,.54],[.48,.43,.28,.54,.47,.65]],[[.35,.45,.39],[.69,.74,.57]],4,
    'Press the perforated fronds into a stencil for numbered turning dials.'),
  plant('crown-step-thistle','Crown-step Thistle','ancient-crownlands',false,[.27,.60],
    [[.48,0,.47,.53,.62,.53],[.21,.15,.46,.51,.20,.53],[.50,.29,.47,.82,.34,.56],
      [.40,.57,.39,.64,.65,.64],[.46,.65,.45,.60,.74,.58]],[[.36,.55,.33],[.65,.48,.65]],2,
    'Spin the dry seed down into a soft pad for transporting intact impressions.'),
  plant('carved-step-bloom','Carved Step Bloom','ancient-crownlands',true,[.68,.89],
    [[.47,0,.46,.52,.37,.52],[.30,.33,.32,.69,.38,.70],[.38,.37,.42,.61,.44,.59],
      [.43,.44,.45,.56,.55,.54],[.44,.18,.29,.54,.22,.47]],[[.46,.54,.33],[.82,.66,.45]],5,
    'Distill the fragrant heads into a protective oil for inscriptions.'),
  plant('seep-ladder-moss','Seep Ladder Moss','verdant-cascades',false,[.28,.57],
    [[.40,0,.45,.54,.07,.60],[.29,.03,.39,.41,.07,.53],[.18,.045,.32,.30,.085,.45],
      [.46,.05,.56,.61,.12,.68],[.57,.09,.62,.70,.14,.73]],[[.27,.53,.39],[.51,.71,.49]],2,
    'Use the sponge-like runners as a filter prelayer.'),
  plant('dripglass-orchid','Dripglass Orchid','verdant-cascades',true,[.65,.85],
    [[.45,0,.51,.49,.61,.55],[.46,.56,.52,.62,.61,.57],[.57,.44,.48,.67,.59,.62],
      [.52,.42,.47,.70,.48,.63],[.41,.22,.37,.52,.28,.54]],[[.38,.61,.37],[.81,.74,.72]],5,
    'Draw a clear varnish from the pendant petals for optical housings.'),
  plant('basin-star','Basin Star','astral-bloom-sanctuaries',false,[.30,.61],
    [[.46,0,.45,.54,.22,.55],[.17,.17,.45,.83,.21,.55],[.46,.17,.18,.55,.21,.82],
      [.37,.16,.36,.64,.24,.64],[.46,.23,.45,.55,.31,.56]],[[.38,.55,.38],[.76,.72,.53]],3,
    'Dry the symmetric flowers as alignment marks on portable maps.'),
  plant('nightwell-threadcup','Nightwell Threadcup','astral-bloom-sanctuaries',true,[.68,.89],
    [[.26,0,.51,.30,.29,.55],[.62,0,.44,.66,.52,.48],[.20,.23,.44,.36,.30,.61],
      [.52,.45,.34,.76,.54,.58],[.60,.52,.42,.68,.63,.50],[.51,.08,.51,.65,.12,.69]],
    [[.34,.49,.42],[.63,.63,.85]],5,
    'Use the filament to wick ink through a narrow instrument nib.')
]);

const distributions=new Map();
for(const kind of archipelagoFlora){
  if(!distributions.has(kind.ecosystem))distributions.set(kind.ecosystem,[]);
  distributions.get(kind.ecosystem).push(kind);
}

function allowsPlant(kind,seed,x,z,distance){
  const [inner,outer]=kind.band;
  return distance>=inner&&distance<=outer&&
    veilreachSeedRoll(seed,x,z,kind.rare?783:781)<(kind.rare?.065:.26);
}

export function sampleArchipelagoFlora(source,x,y,z){
  const profile=readArchipelagoEcosystem(source,x,y,z);
  if(!profile)return null;
  const island=source.archipelago.islands.find(site=>archipelagoSiteDistance(site,x,z)<=1);
  if(Math.min(Math.abs(x-island.x),Math.abs(z-island.z))<3)return null;
  const distance=archipelagoSiteDistance(island,x,z);
  for(const kind of distributions.get(profile.id)??[]){
    if(allowsPlant(kind,source.profile.seed,x,z,distance))return kind;
  }
  return null;
}

export function planArchipelagoFlora(source){
  const rows=[];
  for(const island of source.archipelago?.islands??[]){
    const profile=archipelagoEcosystemFor(island);
    for(const plant of distributions.get(profile?.id)??[]){
      const [,outer]=plant.band;
      const candidates=[];
      for(let dx=-Math.floor(island.radius*outer);dx<=island.radius*outer;dx++)
        for(let dz=-Math.floor(island.radiusZ*outer);dz<=island.radiusZ*outer;dz++){
          if(Math.min(Math.abs(dx),Math.abs(dz))<3)continue;
          const x=island.x+dx,z=island.z+dz,distance=archipelagoSiteDistance(island,x,z);
          if(allowsPlant(plant,source.profile.seed,x,z,distance))candidates.push([x,z,veilreachSeedRoll(source.profile.seed,x,z,789)]);
        }
      candidates.sort((a,b)=>a[2]-b[2]);
      let patches=0;
      for(const [x,z] of candidates){
        let y=island.floor+35;
        while(y>island.floor+1&&source.get(x,y-1,z)===BLOCK.AIR)y--;
        if(sampleArchipelagoFlora(source,x,y,z)!==plant)continue;
        rows.push(Object.freeze({plant,cell:Object.freeze([x,y,z])}));
        if(++patches===(plant.rare?2:8))break;
      }
    }
  }
  return Object.freeze(rows);
}

export function planArchipelagoPlantRenewal({source,world,receipt,now,verifyHarvest,canPlace}){
  if(!Array.isArray(receipt?.cell)||receipt.cell.length!==3||
     !Number.isSafeInteger(receipt.harvestedAt)||receipt.harvestedAt<0||!Number.isSafeInteger(now)||
     !['generator','sourceVersion','seed'].every(key=>receipt.profile?.[key]===source.profile[key]))return null;
  const [x,y,z]=receipt.cell,cell=[x,y,z],key=worldKey(x,y,z),root=[x,y-1,z];
  const plant=sampleArchipelagoFlora(source,x,y,z);
  if(!plant||plant.id!==receipt.id||!verifyHarvest(receipt))return null;
  const due=receipt.harvestedAt+plant.harvest.renewAfter;
  if(!Number.isSafeInteger(due)||now<due||world.edits?.get(key)!==BLOCK.AIR||
     world.get(...cell)!==BLOCK.AIR||world.edits?.has(worldKey(...root))||
     world.get(...root)!==source.get(...root)||world.getPack2State?.(...cell)||
     world.pack3Runtime?.get?.(cell)||world.manual14Layer?.get?.(cell)||
     world.pack5Layer?.cell?.(cell)||!canPlace(cell))return null;
  return Object.freeze({id:plant.id,cell:Object.freeze(cell),due});
}
