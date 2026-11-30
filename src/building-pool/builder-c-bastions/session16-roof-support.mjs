// S16 bounded continuation of Wintergate only; Cragthread already within bound.
import {getBuilderCSession15RoofSuccessors,reinforceS14Roof,auditS14RoofPaths} from './session15-roof-support.mjs';
export function getBuilderCSession16Wintergate(){
 const prior=getBuilderCSession15RoofSuccessors()[0],next=reinforceS14Roof(prior),old=prior.roofBearingSuccessor,d=next.roofBearingSuccessor;
 if(d.before.over5!==48||d.after.over5>=48||d.piers.length>8)throw Error('S16 support scope changed');
 const final={...next,roofBearingSuccessor:{...d,piers:[...old.piers,...d.piers],addedCells:old.addedCells+d.addedCells,before:old.before,priorReachable:old.priorReachable,previousStage:{piers:old.piers.length,after:old.after,remainingReachable:old.remainingReachable},increment:{piers:d.piers,addedCells:d.addedCells,before:d.before,after:d.after},quotaDelta:0}};
 if(auditS14RoofPaths(final).over5!==d.after.over5)throw Error('support discrepancy');
 return final;
}
