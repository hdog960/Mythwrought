import {markExactMarketLegView} from './scout3-market-existing-legs.mjs';
import {scout3WindowProfiles} from './scout3-window.mjs';
import {graniteglowProfile,markGraniteglowView} from './graniteglow-seat-source.mjs';
import {fittedYardProfiles} from './fitted-yard-source.mjs';
import {fittedBearingRuntime} from './fitted-bearing-runtime.mjs';
import {carpenterProfiles,markCarpenterVerifiedView} from './carpenter-seat-source.mjs';

import * as A from './archive518-bearing-source.mjs';
import {bindCragforkBackingOwner} from './combined-source-local-fixtures.mjs';
import * as H from './hall189-bearing-source.mjs';
import * as C from './cragfork-sill-source.mjs';
import {markArchiveVerifiedView,reservedArchiveFixture,archiveFeet,appendArchiveFeet} from './archive518-fixture-runtime.mjs';
import {markHallVerifiedView,reservedHallFixture,hallFeet} from './hall189-fixture-runtime.mjs';
const reg=Object.freeze([
 ...scout3WindowProfiles,
 ...carpenterProfiles,graniteglowProfile,
 ...fittedYardProfiles,
 Object.freeze({candidate:A.archiveCandidate,plan:A.archivePlan,source:A.archiveSource,recipe:A.archiveRecipeSha,rows:A.archiveManualRows,biome:'desert',site:'village',bind:A.bindArchiveBlueprint,resolve:A.resolveArchiveSource,window:A.archiveWindowRow,mount:A.mountArchiveWindow,protect:A.archiveProtectedManual,fixture:A.mountArchiveFixtures}),
 Object.freeze({candidate:H.hallCandidate,plan:H.hallPlan,source:H.hallSource,recipe:H.hallRecipeSha,rows:H.hallManualRows,biome:'snow',site:'town',bind:H.bindHallBlueprint,resolve:H.resolveHallSource,window:H.hallWindowRow,mount:H.mountHallWindow,protect:H.hallProtectedManual,fixture:H.mountHallFixtures}),
 Object.freeze({candidate:C.cragforkCandidate,plan:C.cragforkPlan,source:C.cragforkSource,recipe:C.cragforkRecipeSha,rows:C.cragforkManualRows,biome:'mountain',site:'village',bind:C.bindCragforkBlueprint,resolve:C.resolveCragforkSource,window:C.cragforkWindowRow,mount:C.mountCragforkWindow,validate:C.assertCragforkRows,protect:C.cragforkProtected})
]);
export function sourceLocalProfile(s){return reg.find(r=>r.candidate(s))}
export function sourceLocalCandidate(s){return Boolean(sourceLocalProfile(s))}
export function sourceLocalSource(s){return Boolean(sourceLocalProfile(s)?.source(s))}
export function verifySourceLocalRows(s,rows){sourceLocalProfile(s)?.validate?.(s,rows)}
export function sourceLocalProtect(s,a,rows){const r=sourceLocalProfile(s);if(!r)return false;if(r.protect)return r.protect(s,a);return [...rows.values()].some(row=>r.window(s,row)&&[row.at,...C.cragforkWindowBacking(row)].some(v=>v.join()===a.join()))}
const verified=new WeakSet();
export function markSourceLocalView(view){markExactMarketLegView(view);markArchiveVerifiedView(view);markHallVerifiedView(view);markCarpenterVerifiedView(view);markGraniteglowView(view);fittedBearingRuntime.markView(view);if(view.sources.some(sourceLocalCandidate))verified.add(view);return view}
export function mountSourceLocalWindow(row,raw,world,sources,readSourceRow,readRow){const fit=fittedBearingRuntime.fittedManualRow(row,raw,world,sources,readSourceRow,readRow);if(fit!==row)return fit;const matches=sources.flatMap(s=>{const p=sourceLocalProfile(s);return p?.window(s,raw)?[[p,s]]:[]});if(!matches.length)return row;if(matches.length!==1||readSourceRow?.(row.at)!==raw)throw Error('Exact authored source-local window required');const [[p,s]]=matches;return p.mount(row,world,s,readSourceRow,readRow)}
export function sourceLocalFixtureMount(world,view){const chosen=view.sources.filter(sourceLocalCandidate);if(!chosen.length)return false;if(chosen.length!==1||!verified.has(view)||!sourceLocalSource(chosen[0]))throw Error('One exact authenticated source-local mounted owner required');const p=sourceLocalProfile(chosen[0]);return p.fixture? p.fixture(world,view):bindCragforkBackingOwner(world,chosen[0],view)}
