// HB6 S26 bounded service successors; original source stays immutable.
import {reinforceHearthsServiceBearing} from './session24-bearing.mjs';
import {getHearthsSession20Services} from './session20-services.mjs';
import {getHearthsSession21Services} from './session21-services.mjs';
export function getHearthsSession26BearingPriors(){const rows=[getHearthsSession20Services()[1],...getHearthsSession21Services()];const ids=['r1:greenhouse:temperate:large:004','r1:farm-barn:desert:medium:004','r1:bathhouse:snow:medium:003'];if(rows.some((b,i)=>b.id!==ids[i]))throw Error('S26 identity changed');return rows;}
export function getHearthsSession26BearingSuccessors(){return getHearthsSession26BearingPriors().map(b=>reinforceHearthsServiceBearing(b));}
