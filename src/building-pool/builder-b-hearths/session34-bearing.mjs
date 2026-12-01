// HB6 S34 bounded same-ID successors, original geometry immutable.
import {reinforceHearthsServiceBearing} from './session24-bearing.mjs';
import {getHearthsSession33Services} from './session33-services.mjs';
import {getHearthsSession32BearingSuccessors} from './session32-bearing.mjs';
export function getHearthsSession34BearingPriors(){const rows=[...getHearthsSession33Services(),...getHearthsSession32BearingSuccessors().map(s=>s.effective)];const ids=["r1:farm-barn:enchanted-forest:medium:002","r1:fishing-lodge:mountain:small:002","r1:farm-barn:desert:large:003","r1:bathhouse:desert:large:003","r1:farm-barn:snow:small:004","r1:greenhouse:snow:medium:003","r1:fishing-lodge:desert:medium:004","r1:harbor-office:desert:large:003"];if(rows.length!==ids.length||rows.some((b,i)=>b.id!==ids[i]))throw Error('S34 identity changed');return rows;}
export function getHearthsSession34BearingSuccessors(){return getHearthsSession34BearingPriors().map(b=>reinforceHearthsServiceBearing(b));}
