// HB6 S25 bounded same-ID service successors. Reconstruct exact S24 inputs, never overwrite originals.
import {reinforceHearthsServiceBearing} from './session24-bearing.mjs';
import {getHearthsSession20Services} from './session20-services.mjs';
import {getHearthsSession23Services} from './session23-services.mjs';
export function getHearthsSession25BearingPriors(){
 const b23=getHearthsSession23Services();
 const rows=[reinforceHearthsServiceBearing(getHearthsSession20Services()[0]).effective,reinforceHearthsServiceBearing(b23[0]).effective,b23[1]];
 const expected=['r1:farm-barn:temperate:small:002','r1:stable:temperate:medium:001','r1:fishing-lodge:snow:medium:003'];
 if(rows.some((b,i)=>b.id!==expected[i]))throw Error('S25 bearing identity changed');
 return rows;
}
export function getHearthsSession25BearingSuccessors(){return getHearthsSession25BearingPriors().map(b=>reinforceHearthsServiceBearing(b));}
