// Validate every supplied run, including inactive runs; completeness itself is an owner-authenticated property.
import {validateQuestRun} from './quest-engine.mjs';
export function validateCompleteRuns(scope,rows,verify){
 try{
 if(!Array.isArray(rows)||rows.length>32||typeof verify!=="function"||verify(rows,scope)!==true)return false;
 const seen=new Set(),live=new Set();
 for(const {definition:d,run:r} of rows){
 if(!validateQuestRun(d,r)||!["worldId","profileId","generation","actorId"].every(k=>r.scope[k]===scope[k]))return false;
 const key=JSON.stringify([d.id,r.attempt]);
 if(seen.has(key))return false;seen.add(key);
 if(["active","ready"].includes(r.status)){if(live.has(d.id))return false;live.add(d.id);}
 if(r.status==="completed"&&(typeof r.completionClaim!=="string"||!/^[A-Za-z0-9:._/-]{1,128}$/.test(r.completionClaim)))return false;
 if(r.status!=="completed"&&Object.hasOwn(r,"completionClaim"))return false;
 }
 return true;
 }catch{return false;}
}
