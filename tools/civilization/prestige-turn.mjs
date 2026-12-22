// One authored original at one quarter turn that its own contract allows.
// Geometry only. This reads no world and grants no site, placement or catalog row.
import {orientFoundationContact} from '../../src/civilization/settlement-foundation-centers.mjs';
import {settlementFootprintBounds} from '../../src/civilization/settlement-footprint-cuts.mjs';

const sides=['north','east','south','west'], outward=[[0,-1],[1,0],[0,1],[-1,0]], quarter=t=>[0,1,2,3].includes(t);
const need=(ok,why)=>{if(!ok)throw Error(why);};

/** The turn to place this contract at, or undefined. Turn zero is used wherever it is allowed, as before. Otherwise the
 *  contract must name exactly one proven turn. Several turns without zero need an owner's choice, so none is picked. */
export function contractTurn(contract) {
  const turns=contract?.orientations;
  if(!Array.isArray(turns)||!turns.length||!turns.every(quarter))return undefined;
  return turns.includes(0)?0:turns.length===1?turns[0]:undefined;
}

/** Footprint, contacts and entrance side of one contract at an allowed turn, as offsets from the placed origin.
 *  `step` counts cells in from the outer wall line in front of the door: 0 is on that line, negative is outside. */
export function orientPrestigeContract(contract,turns) {
  need(quarter(turns)&&contract.orientations.includes(turns),'Turn '+turns+' is not allowed for '+contract.canonicalId);
  need(contract.entrances.length===1,'Expected one authored entrance');
  const [width,,depth]=contract.dimensions, [{at:[a,,c],facing}]=contract.entrances, side=sides.indexOf(facing);
  need(side>=0,'Unknown authored entrance side');
  const turned=(x,z)=>orientFoundationContact(x,z,width,depth,turns);
  const {max:[w,d]}=settlementFootprintBounds({width,depth},{origin:[0,0,0],turns});
  const foundations=contract.foundations.map(([x,z])=>turned(x,z));
  need([...foundations,turned(a,c)].every(([x,z])=>x>=0&&x<w&&z>=0&&z<d),'Contract cell outside its own footprint');
  const inset=[c,width-1-a,depth-1-c,a][side], world=(side+turns)%4;
  const from=([x,z],[dx,dz])=>step=>[x+dx*(inset-step),z+dz*(inset-step)];
  return {turns,w,d,foundations,facing:sides[world],out:outward[world],inset,
    /** Authored column at that step, for reading the untouched blueprint. */
    authored:from([a,c],outward[side]),
    /** The same column after turning, for reading the world. */
    column:from(turned(a,c),outward[world])};
}

/** The one turn a pinned native report proved for this exact source. A hint only: the caller still rebuilds the contract at
 *  that turn, matches its own pinned contract digest and passes the turn to assessIntrinsicReuse. */
export function reportedTurn(report,{canonicalId,sourceVersion}) {
  const turns=new Set((report?.results??[]).filter(r=>r?.canonicalId===canonicalId&&r.sourceVersion===sourceVersion).map(r=>r.turns));
  const [turn]=turns;
  need(turns.size===1&&quarter(turn),'The native report does not prove one turn for '+canonicalId);
  return turn;
}
