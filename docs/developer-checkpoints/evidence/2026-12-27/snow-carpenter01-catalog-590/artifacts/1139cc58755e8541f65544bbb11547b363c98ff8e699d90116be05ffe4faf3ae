import {BLOCK} from '../voxel.mjs';
import {ENVIRONMENT_GROUND as rock} from '../environment-ground.mjs';
import {veilreachSeedRoll} from '../veilreach/generation.mjs';
import {archipelagoSiteDistance} from './frontier-ecosystems.mjs';
import {observeFrontierMineral} from './frontier-minerals.mjs';

function mineral(slug,name,reliefs,salt,band,processing){
  return Object.freeze({
    id:'veilreach:resource:'+slug,name,classification:'mineral',reliefs:Object.freeze(reliefs),salt,band,processing,
    hostMaterials:Object.freeze([rock.gneiss,rock.scree,rock.slate]),
    requiredTool:'artifice:tool:bound-wedge'
  });
}

export const archipelagoMinerals=Object.freeze([
  mineral('lift-mica','Lift Mica',['twin-ridge','braided-ridge'],811,
    (x,y,z)=>y>=0&&y<=12&&Math.abs(z-Math.round(4*Math.sin(x/5)))<=2,
    'Split into fine heat-resistant leaves for lamp shades.'),
  mineral('sunspire-copper-flake','Sunspire Copper Flake',['scree-fan'],812,
    (x,y,z)=>y>=0&&y<=12&&z<=-1&&Math.abs(x+z*.42)<=6,
    'Sort and cold-work the flakes into a pliable binding strip.'),
  mineral('honey-opal','Honey Opal',['karst-bowl','caldera'],813,
    (_x,y,_z,r)=>y>=0&&y<=17&&r>=.37&&r<=.69,
    'Lap into a translucent insert for reading a fluid sight.'),
  mineral('crown-pyrite','Crown Pyrite',['split-plateau'],814,
    (x,y,z)=>y>=2&&y<=16&&Math.abs(x-z*.45)<=6,
    'Crush and grade angular grains for a sparking component.'),
  mineral('garnet-chert','Garnet Chert',['overhang'],815,
    (x,y,z)=>y>=-2&&y<=10&&x<=-3&&Math.abs(z-3)<=7,
    'Dress the dense red stone into a reusable edge for marking hard surfaces.'),
  mineral('cleft-fluorspar','Cleft Fluorspar',['slot-canyon','vaulted-rib'],816,
    (x,y,z)=>y>=0&&y<=14&&Math.abs(x+z-3)<=4,
    'Grind soft grains into a polish for navigation instruments.'),
  mineral('frost-line-tin','Frost-line Tin',['stair'],817,
    (x,y,z)=>y>=2&&y<=18&&x>=2&&Math.abs(z-Math.floor(x/2))<=5,
    'Consolidate weathered grains into solder for a repaired probe.'),
  mineral('ember-ironstone','Ember Ironstone',['talus-ramp'],818,
    (x,y,z)=>y>=0&&y<=13&&x>0&&Math.abs(z+Math.floor(x/3))<=4,
    'Break the iron-rich gravel and sort it for a durable bracket.'),
  mineral('cliff-lodestone','Cliff Lodestone',['cliff','bastion'],819,
    (x,y,z)=>y>=4&&y<=19&&z>=4&&Math.abs(x)<=7,
    'Select a consistent fragment for an unpowered heading instrument.')
]);

const byRelief=new Map(archipelagoMinerals.flatMap(ore=>ore.reliefs.map(relief=>[relief,ore])));

export function sampleArchipelagoMineral(source,x,y,z){
  if(![x,y,z].every(Number.isSafeInteger))return null;
  for(const island of source.archipelago?.islands??[]){
    const ore=byRelief.get(island.relief);
    if(!ore)continue;
    const dx=x-island.x,dz=z-island.z,dy=y-island.floor;
    const radius=archipelagoSiteDistance(island,x,z);
    if(radius<.20||radius>.83||!ore.band(dx,dy,dz,radius)||
       veilreachSeedRoll(source.profile.seed,x,z,ore.salt)>=.62)continue;
    if(!ore.hostMaterials.includes(source.get(x,y,z))||
       source.get(x,y+1,z)!==BLOCK.AIR||source.get(x,y+2,z)!==BLOCK.AIR)continue;
    return ore;
  }
  return null;
}

export const observeArchipelagoMineral=attempt=>observeFrontierMineral({...attempt,sample:sampleArchipelagoMineral});
