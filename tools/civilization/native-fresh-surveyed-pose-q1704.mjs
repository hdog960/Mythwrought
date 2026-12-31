import assert from'node:assert/strict';
// Fresh nominated poses are not retained placements. The caller must still
// execute stock survey, hill, material, mount and owner checks.
export function nativeFreshSurveyedPose({enabled,source,version,site,origin,turns,expected,retained,retainedWorld}){if(!enabled)return null;assert(!retained&&!retainedWorld,'Fresh surveyed nomination cannot be retained');assert.deepEqual([source,version,site,origin,turns],[expected.id,expected.version,expected.site,expected.origin,expected.turns]);assert(origin.length===3&&origin.every(Number.isSafeInteger)&&Number.isSafeInteger(turns));return Object.freeze({origin:[...origin],turns,exactHorizontal:(x,z,q)=>x===origin[0]&&z===origin[2]&&q===turns,allowsBaseY:y=>y===origin[1]});}
