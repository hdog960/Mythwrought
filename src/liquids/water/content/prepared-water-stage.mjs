// Creator-approved in-game preparation policy. Private finite water debit only.
// The authoritative host must bind source provenance, vessel, heat completion,
// station, actor and transaction; no inventory grant or live adoption occurs here.
export const PREPARED_WATER_ITEM='artifice:material:prepared-water-portion';
const token=v=>typeof v==='string'&&v.length>0&&v.length<=160&&/^[A-Za-z0-9:_./-]+$/.test(v);
const rev=v=>Number.isSafeInteger(v)&&v>=0&&v<Number.MAX_SAFE_INTEGER;
const point=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isSafeInteger)&&p[1]>=-210&&p[1]<=256;
const same=(a,b)=>point(a)&&point(b)&&a.every((v,i)=>v===b[i]);
export function createPreparedWaterStage({codec,createLiquidEngine,engineOptions,readAuthority,unitsPerPortion}={}){
  if(typeof codec?.validate!=='function'||typeof codec?.encode!=='function'||typeof createLiquidEngine!=='function'||
     typeof readAuthority!=='function'||!engineOptions||!Number.isInteger(unitsPerPortion)||unitsPerPortion<1||unitsPerPortion>8)
    throw new TypeError('Explicit shared codec, authentic host and approved portion mapping required');
  function stage({shared,request}={}){
    if(!request||!['world','policy','source','actor','attempt','vessel','station'].every(k=>token(request[k]))||
       !rev(request.expectedRevision)||!point(request.cell))return null;
    const q=Object.freeze({world:request.world,policy:request.policy,source:request.source,actor:request.actor,
      attempt:request.attempt,vessel:request.vessel,station:request.station,expectedRevision:request.expectedRevision,
      cell:Object.freeze([...request.cell])});
    const state=codec.validate(shared);
    if(state.worldId!==q.world||state.policyId!==q.policy||state.revision!==q.expectedRevision)return null;
    const authorized=()=>{
      const o=readAuthority(q);
      return o&&['world','policy','source','actor','attempt','vessel','station','expectedRevision'].every(k=>o[k]===q[k])&&
        same(o.cell,q.cell)&&o.resident===true&&o.allowed===true&&o.protected===false&&o.finite===true&&
        o.sourceEligible===true&&o.vesselEligible===true&&o.heatComplete===true&&o.stationEligible===true&&
        o.creative===false&&o.unitsPerPortion===unitsPerPortion;
    };
    if(!authorized())return null;
    const engine=createLiquidEngine({...engineOptions,snapshot:state.resident});
    const cell=engine.getCell(...q.cell);
    if(!cell||cell.id!=='water'||cell.units<unitsPerPortion||Object.keys(cell.quantities).length!==0)return null;
    const taken=engine.extract(...q.cell,unitsPerPortion);
    if(!taken||taken.id!=='water'||taken.units!==unitsPerPortion||Object.keys(taken.quantities).length!==0)return null;
    const next=codec.validate({...state,revision:state.revision+1,resident:engine.save()});
    const encoded=codec.encode(next);
    if(!authorized())return null;
    return Object.freeze({expectedRevision:state.revision,shared:next,encoded,request:q,
      debit:Object.freeze({liquid:'water',source:q.source,cell:q.cell,units:unitsPerPortion}),
      proposedCredit:Object.freeze({item:PREPARED_WATER_ITEM,quantity:1})});
  }
  return Object.freeze({stage});
}
