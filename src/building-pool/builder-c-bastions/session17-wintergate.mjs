// S17 Wintergate final bounded bearing-distance successor.
import {getBuilderCSession16Wintergate} from './session16-roof-support.mjs';
import {reinforceS14Roof,auditS14RoofPaths} from './session15-roof-support.mjs';
export function getBuilderCSession17Wintergate(){
 const prior=getBuilderCSession16Wintergate(),next=reinforceS14Roof(prior),old=prior.roofBearingSuccessor,d=next.roofBearingSuccessor;
 if(d.before.over5!==12||d.after.over5!==0||d.piers.length!==4)throw Error('S17 support scope changed');
 const final={...next,roofBearingSuccessor:{...d,piers:[...old.piers,...d.piers],addedCells:old.addedCells+d.addedCells,before:old.before,priorReachable:old.priorReachable,previousStage:{piers:old.piers.length,after:old.after,remainingReachable:old.remainingReachable},increment:{piers:d.piers,addedCells:d.addedCells,before:d.before,after:d.after},quotaDelta:0}};
 if(auditS14RoofPaths(final).over5!==0)throw Error('support discrepancy');return final;
}
