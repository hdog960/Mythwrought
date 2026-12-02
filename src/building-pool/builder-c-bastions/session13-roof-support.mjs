// S13 same-ID Moonvine continuation: preserve the original and the eight-pier S12 successor.
import {getBuilderCSession12RoofSuccessors,reinforceMoonvineRoof,auditS10RoofPaths} from './session12-roof-support.mjs';
export function getBuilderCSession13RoofSuccessor(){
 const prior=getBuilderCSession12RoofSuccessors()[0],next=reinforceMoonvineRoof(prior),old=prior.roofBearingSuccessor,d=next.roofBearingSuccessor;
 if(d.piers.length!==1||d.piers[0].x!==48||d.piers[0].z!==48||d.before.over5!==9||d.after.over5!==1)throw Error('protected S13 support scope changed');
 const final={...next,roofBearingSuccessor:{...d,piers:[...old.piers,...d.piers],addedCells:old.addedCells+d.addedCells,before:old.before,priorReachable:old.priorReachable,previousStage:{piers:old.piers.length,after:old.after,remainingReachable:old.remainingReachable},increment:{piers:d.piers,addedCells:d.addedCells,before:d.before,after:d.after},quotaDelta:0}};
 if(auditS10RoofPaths(final).over5!==1)throw Error('remaining support scope changed');
 return final;
}
