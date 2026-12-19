import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { readVillagePlacementSave } from '../../src/civilization/placement-save-repair.mjs';
import { consecutiveVillageRoadStages, openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { settlementClassForSite } from '../../src/civilization/settlement-identity.mjs';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const imageSha = image => sha(JSON.stringify(image));
const describe = (bytes, sequence) => ({ bytes, sha256: sha(bytes), sequence, formatVersion: JSON.parse(bytes).version });

/** Optional one-shot artifact writer for developer audits, never a player save or receipt. */
export function createTownRoadDiagnosticCapture(output) {
  if (output === undefined) return undefined;
  assert.ok(typeof output === 'string' && output.length);
  let captured = false;
  return async ({ scope, placement, paving, reopened, storage, services }) => {
    if (captured) return false;
    assert.ok(settlementClassForSite(scope.site) === 'town' && consecutiveVillageRoadStages(placement,paving,scope),
      'Not a consecutive native Town stage pair in the exact scope');
    const { stage: mounted } = openVillagePlacementStage(paving,scope);
    const { source, world } = reopened;
    assert.ok(source === 'primary' && world.seed === scope.seed &&
      world.base.generationProfile.generator === scope.generator, 'Wrong cold world');
    assert.deepEqual(readVillagePlacementSave(storage,scope.seed,{ includePack3:Object.hasOwn(mounted.staged,'pack3'),
      includeConstructionFence:Object.hasOwn(mounted.staged,'constructionFence') }),mounted.staged,'Stale cold owner bytes');
    assert.equal(JSON.stringify(world.save()),mounted.staged.base[0],'Stale cold terrain');
    assert.ok(mounted.road.length && mounted.road.every(({at,state}) =>
      world.get(...at) === state.id && world.getPack2State(...at)?.rotation === state.rotation),'Stale cold road');
    const { ok, beds, minimumResidents, missing } = services;
    assert.ok(typeof ok === 'boolean' && Number.isSafeInteger(beds) && Number.isSafeInteger(minimumResidents) &&
      Array.isArray(missing) && missing.every(reason => typeof reason === 'string'),'Missing observed stock service result');
    const { stage: initial } = openVillagePlacementStage(placement,scope);
    const diagnostic = { kind:'candidate-only-native-road-diagnostic', version:1, scope,
      placement:{ ...describe(placement,1), beforeSha256:imageSha(initial.before), afterSha256:imageSha(initial.staged) },
      paving:{ ...describe(paving,2), beforeSha256:imageSha(mounted.before), afterSha256:imageSha(mounted.staged),
        roadCells:mounted.road.length },
      observedServices:{ok,beds,minimumResidents,missing} };
    await writeFile(output,JSON.stringify(diagnostic)+'\n',{flag:'wx'});
    captured = true;
    return true;
  };
}
