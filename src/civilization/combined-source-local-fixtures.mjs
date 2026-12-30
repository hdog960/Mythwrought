import {graniteglowReserved} from './graniteglow-seat-source.mjs';
import {fittedBearingRuntime} from './fitted-bearing-runtime.mjs';
import {carpenterFeet,reservedCarpenterFixture} from './carpenter-seat-source.mjs';
import * as C from './cragfork-sill-source.mjs';
import {cragforkPin} from './cragfork-sill-pins.mjs';
import {reservedArchiveFixture,archiveFeet,appendArchiveFeet} from './archive518-fixture-runtime.mjs';
import {reservedHallFixture,hallFeet} from './hall189-fixture-runtime.mjs';
export function sourceLocalFeet(state,cell){const a=archiveFeet(state,cell),h=hallFeet(state,cell),c=carpenterFeet(state,cell);if([a,h,c].filter(Boolean).length>1)throw Error('Conflicting source-local fixture ownership');return a??h??c}
export const appendSourceLocalFeet=appendArchiveFeet;
const cragWorlds=new WeakMap();
export function bindCragforkBackingOwner(world,source,view){if(!C.cragforkSource(source)||!view.sources.some(s=>C.cragforkSource(s)&&JSON.stringify(s)===JSON.stringify(source)))throw Error('Cragfork backing owner not exact');for(const local of cragforkPin.windows){const a=local.at.map((v,i)=>v+source.origin[i]),row=view.readSourceRow(a);if(!C.cragforkWindowRow(source,row)||view.readRow(a)!==row||world.get(...a)!==0||C.cragforkWindowBacking(row).some(v=>world.get(...v)!==4))throw Error('Cragfork authored window and timber backing are not physically intact');}const old=cragWorlds.get(world);if(old&&JSON.stringify(old)!==JSON.stringify(source))throw Error('Cragfork backing owner changed');cragWorlds.set(world,Object.freeze(structuredClone(source)));return true}
export function sourceLocalReserved(world,x,y,z){return graniteglowReserved(world,[x,y,z])||fittedBearingRuntime.reserved(world,x,y,z)||reservedCarpenterFixture(world,x,y,z)||reservedArchiveFixture(world,x,y,z)||reservedHallFixture(world,x,y,z)||C.cragforkProtected(cragWorlds.get(world),[x,y,z])}
