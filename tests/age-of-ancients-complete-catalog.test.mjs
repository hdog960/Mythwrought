import {test} from 'node:test';
import {ancientCatalog} from '../src/age-of-ancients/catalog.mjs';
import {statueAssets} from '../src/age-of-ancients/statue-assets.mjs';
import {effectiveFirstShrines} from '../src/age-of-ancients/shrine-support-successors.mjs';
import {secondShrines} from '../src/age-of-ancients/shrine-blueprints-02.mjs';
import {thirdShrines} from '../src/age-of-ancients/shrine-blueprints-03.mjs';
import {fourthShrines} from '../src/age-of-ancients/shrine-blueprints-04.mjs';
import {fifthShrines} from '../src/age-of-ancients/shrine-blueprints-05.mjs';
import {createPackedStatues} from '../src/age-of-ancients/statue-packed.mjs';
import {buildCompleteCatalog,effectiveShrines} from '../src/age-of-ancients/complete-catalog.mjs';
function verifyComplete(defs,assets,plans,packed,build){let checks=0;const ok=(v,m)=>{if(!v)throw Error(m);checks++};const rows=build(defs,assets,plans,packed);let cells=0,boxes=0,faces=0;for(const r of rows){const d=r.definition;ok(r.plan.slug===d.slug,"slug");ok(r.asset.statueId===d.statueId,"asset");ok(r.packedEntry.statueId===d.statueId,"packed");ok(Object.keys(d.provisionalEffects).length>0,"effects");ok(r.asset.collisionBoxes.length<=32,"released shape limit");ok(r.plan.cells.every(c=>[3,4,5,8].includes(c[3])),"materials");cells+=r.plan.cells.length;boxes+=r.asset.collisionBoxes.length;faces+=r.asset.exposedFaces.length}
 ok(cells===12742,"effective cells");ok(boxes===176,"collision boxes");ok(faces===15302,"faces");const bytes=packed.atlas.byteLength+packed.entries.reduce((n,e)=>n+e.codes.byteLength,0);ok(bytes===64024,"bytes");for(const args of [[defs.slice(1),assets,plans,packed],[defs,assets,[...plans.slice(1),plans[1]],packed],[defs,assets,plans,{...packed,entries:packed.entries.slice(1)}],[defs,assets,[{...plans[0],statueId:"invalid"},...plans.slice(1)],packed]]){let rejected=false;try{build(...args)}catch{rejected=true}ok(rejected,"invalid join denied")}return {checks,cells,boxes,faces,bytes}}
test('complete ancient source identity and asset closure',()=>verifyComplete(ancientCatalog,statueAssets,effectiveShrines,createPackedStatues(),buildCompleteCatalog));
