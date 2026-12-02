// S18 bounded Sunspire continuation; Fernweave already within bound.
import {getBuilderCSession17RoofSuccessors,reinforceS16Roof,auditS16RoofPaths} from './session17-roof-support.mjs';
export function getBuilderCSession18Sunspire(){
 const prior=getBuilderCSession17RoofSuccessors()[0],next=reinforceS16Roof(prior),old=prior.roofBearingSuccessor,d=next.roofBearingSuccessor;
 if(d.before.over5!==28||d.after.over5>=28||d.piers.length>8)throw Error('S18 support scope changed');
 const final={...next,roofBearingSuccessor:{...d,piers:[...old.piers,...d.piers],addedCells:old.addedCells+d.addedCells,before:old.before,priorReachable:old.priorReachable,previousStage:{piers:old.piers.length,after:old.after,remainingReachable:old.remainingReachable},increment:{piers:d.piers,addedCells:d.addedCells,before:d.before,after:d.after},quotaDelta:0}};
 if(auditS16RoofPaths(final).over5!==d.after.over5)throw Error('support discrepancy');return final;
}
