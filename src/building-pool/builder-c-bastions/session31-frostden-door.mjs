import {SPECS} from './session29-commerce.mjs';
import {buildCommerce} from './session4-commerce.mjs';
export const FROSTDEN_SPEC={...SPECS[2],partitions:SPECS[2].partitions.map(p=>p[0]==='z'&&p[1]===31?[...p.slice(0,4),[35,36]]:p)};
export function getFrostdenDoorSuccessor(){return buildCommerce(FROSTDEN_SPEC);}
