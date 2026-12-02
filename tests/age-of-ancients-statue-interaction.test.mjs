import {test} from 'node:test';
import {statueAssets} from '../src/age-of-ancients/statue-assets.mjs';
import {effectiveFirstShrines} from '../src/age-of-ancients/shrine-support-successors.mjs';
import {secondShrines} from '../src/age-of-ancients/shrine-blueprints-02.mjs';
import {thirdShrines,bodyRoute} from '../src/age-of-ancients/shrine-blueprints-03.mjs';
import {fourthShrines} from '../src/age-of-ancients/shrine-blueprints-04.mjs';
import {fifthShrines} from '../src/age-of-ancients/shrine-blueprints-05.mjs';
import {interactionWitness} from '../src/age-of-ancients/statue-interaction.mjs';
function qualifyInteractions(plans,assets,bodyRoute){let checks=0;const results=[];const ok=(v,m)=>{if(!v)throw Error(m);checks++};for(const p of plans){const a=assets.entries.find(v=>v.statueId===p.statueId);ok(!!a,"asset");const r=interactionWitness(p,a,bodyRoute(p));ok(r.approaches.length>0,"no unobstructed actual statue hit "+p.slug);for(const w of r.approaches){ok(w.hitDistance>=0&&w.hitDistance<=6,"reach");ok(w.feet.every(Number.isFinite),"position")}results.push({slug:r.slug,approaches:r.approaches.length,rays:r.rays,bodyChecks:r.bodyChecks})}return {checks,results}}
test('actual statue box line of sight and local body-safe approach for every shrine',()=>qualifyInteractions([...effectiveFirstShrines,...secondShrines,...thirdShrines,...fourthShrines,...fifthShrines],statueAssets,bodyRoute));
