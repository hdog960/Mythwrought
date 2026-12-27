import assert from'node:assert/strict';import{saveFingerprint}from'../../src/persistence.mjs';
// Normal Settings Save can report success for world edits when no resident
// worker was available to save. A valid actual workday is separately mandatory.
export function verifySchoolSavedWorkday(raw,{workerId,placementSha256}){
 assert(typeof raw==='string'&&raw.length>0,'Normal Settings Save did not persist the actual teacher workday');const{payload,checksum}=JSON.parse(raw);assert(typeof payload==='string'&&saveFingerprint(payload)===checksum,'Teacher workday checksum mismatch');const value=JSON.parse(payload);assert.deepEqual([value.version,value.id,value.placement],[1,workerId,placementSha256]);assert(value.movement&&Array.isArray(value.movement.position)&&value.movement.position.length===3&&value.movement.position.every(Number.isFinite));return value;
}
export function verifySchoolResidentSaveSubject(worker,{workerId,registrationRevision=1,placementRevision=1}){
 assert(worker?.id===workerId&&worker.registrationRevision===registrationRevision&&worker.placementRevision===placementRevision&&worker.actor?.grounded===true&&['active','idle'].includes(worker.actor.state)&&!worker.distant,'Teacher must be actual resident grounded same registration for Save');return true;
}
