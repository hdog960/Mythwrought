import assert from'node:assert/strict';
import{startColdCustody}from'../../tests/helpers/civ-prestige-cold-custody-observed.mjs';
// Validate actual custody API while the target profile is absent. No browser,
// server, navigation, or role activities are performed by this factory.
export async function prepareSchoolObservedCustody(profile,origin,{factory=startColdCustody}={}){
 const c=await factory(profile,origin);
 assert(c?.data?.origin===origin&&Array.isArray(c.data.launches)&&c.data.launches.length===0,'school custody is not fresh');
 for(const name of ['begin','observeNavigation','closed'])assert.equal(typeof c[name],'function','School observed custody missing '+name);
 return c;
}
