// Reuse exact reviewed watchtower runners without carrying a prior browser profile.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {dirname,resolve} from 'node:path';
const sha=b=>createHash('sha256').update(b).digest('hex');
export function prepareWatchtowerAttemptRunner(raw,expectedSha256){
 assert.equal(sha(raw),expectedSha256,'Archived runner hash changed');
 const s=raw.toString('utf8');
 assert(s.includes('startColdCustody(profile,origin)'),'Exact cold custody guard required');
 const literal=/\bprofile=(['"])(?:[A-Za-z]:[\\/])[^'"\r\n]+\1/g;
 const dynamic="profile=resolve(out,'chrome-profile')";
 const matches=[...s.matchAll(literal)]; const dynamicCount=s.split(dynamic).length-1;
 assert(matches.length+dynamicCount===1,'Exactly one recognized unique attempt profile binding required');
 const prepared=matches.length?s.replace(literal,dynamic):s;
 assert(prepared.includes('startColdCustody(profile,origin)'),'Cold custody guard retained');
 return prepared;
}
export function assertWatchtowerPlanAvailable(source,runnerPath){
 const references=[...source.matchAll(/read\(['"](\.\.\/visual-plan[^'"]+\.json)['"]\)/g)].map(m=>m[1]);
 for(const rel of new Set(references)){
   const path=resolve(dirname(runnerPath),rel);
   assert(existsSync(path),'Missing exact source-bound exterior plan before browser launch: '+path);
   const plan=JSON.parse(readFileSync(path,'utf8'));
   assert(plan.views?.length>0&&!plan.uncovered?.length,'Incomplete exterior plan before browser launch');
 }
}
export function assertWatchtowerRunnerDependencies(source,runnerPath){
 const root=dirname(runnerPath);
 // The archived runner is a separate installation: do not defer missing imports
 // or the custody helper's byte-read dependency until the browser task is dispatched.
 const imports=[...source.matchAll(/(?:from\s*|import\(\s*)['"](\.\/[^'"]+)['"]/g)].map(m=>m[1]);
 const closure=new Set([...imports,'./tests/helpers/civ-prestige-cold-custody.mjs','./tests/civ-prestige-initial-road-browser.mjs','./nonblock-stage-assets.json']);
 for(const rel of closure)assert(existsSync(resolve(root,rel)),'Missing exact watchtower runtime dependency before browser launch: '+rel);
 return [...closure].sort();
}
export function assertFreshWatchtowerAttempt(out){assert(!existsSync(resolve(out)),'Attempt output already exists; preserve historical report and choose a fresh attempt directory');}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [input,pin,runnerOut,attemptOut]=process.argv.slice(2);assert(attemptOut,'INPUT ARCHIVED_SHA256 NEW_RUNNER NEW_ATTEMPT_DIRECTORY');
 assertFreshWatchtowerAttempt(attemptOut);
 const source=prepareWatchtowerAttemptRunner(readFileSync(input),pin);assertWatchtowerPlanAvailable(source,runnerOut);assertWatchtowerRunnerDependencies(source,runnerOut);writeFileSync(runnerOut,source,{flag:'wx'});
 console.log(JSON.stringify({runnerSha256:sha(Buffer.from(source)),attemptOut,profile:resolve(attemptOut,'chrome-profile')}));
}

