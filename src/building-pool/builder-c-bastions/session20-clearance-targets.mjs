import {getBuilderCSession18Sunspire} from './session18-sunspire.mjs';
import {getBuilderCSession19RoofSuccessors} from './session19-roof-support.mjs';
import {getBuilderCSession20RoofSuccessors} from './session20-roof-support.mjs';
export function incrementalTargets(){return [{stage:18,bp:getBuilderCSession18Sunspire()},...getBuilderCSession19RoofSuccessors().map(bp=>({stage:19,bp})),...getBuilderCSession20RoofSuccessors().map(bp=>({stage:20,bp}))];}
export const pierBoxes=bp=>bp.roofBearingSuccessor.increment.piers.flatMap(({x,z})=>[2,3,4,5].map(y=>[x,y,z,x+1,y+1,z+1]));
export const overlap=(a,b)=>[0,1,2].every(i=>a[i+3]>b[i]+1e-7&&a[i]<b[i+3]-1e-7);
export const shift=(b,at)=>b.map((v,i)=>v+at[i%3]);
