import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { receiveGardenCourtTown } from '../tools/civilization/garden-court-town.mjs';

const evidence = new URL('../docs/developer-checkpoints/evidence/2026-12-22/', import.meta.url), towns = 'garden-court-temperate-towns/';
const read = async name => { const bytes = await readFile(new URL(name, evidence)); return name.endsWith('.gz') ? gunzipSync(bytes) : bytes; };
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const pins = { alderreach: 'a5407103a95bb5b5fa3b5019136199a32f8492dccf41d81a5aa78fd89e81f744', willowford: '4387d9f87c6d560bc53fc1b40bf3bf6b0fb447b5dc443f7c939adccbec2bcd60' };

test('two independent stock Temperate Towns hold the exact infirmary, a walkable road and its own healer route', async () => {
  const expected = { alderreach: ['civ:surface-v1:-1777979795:2:-3', [1995, 8, -1908]], willowford: ['civ:surface-v1:27051:4:-3', [3520, 9, -1886]] };
  for (const [name, [site, origin]] of Object.entries(expected)) {
    const town = receiveGardenCourtTown(await read(towns + name + '-pair.json.gz'), { pairSha256: pins[name] });
    assert.deepEqual([town.scope.site, town.plot.origin, town.road.length, town.approach.length, town.admitted, town.grantsAuthority], [site, origin, 5, 22, false, false]);
    const survey = JSON.parse(await read(towns + name + '-survey.json')), [{ accepted }] = survey.results;
    assert.deepEqual([survey.builderHead, survey.saveUnchanged, survey.productionQualified, accepted.origin, accepted.stageSha256, accepted.pavedStageSha256],
      ['adcdef7351e4c18a0129c50624cad4f7889e828b', true, false, origin, town.placementSha256, town.pavedStageSha256]);
    assert.deepEqual(accepted.interiors.rooms.map(({ kind }) => kind), ['treatment', 'recovery', 'waiting', 'herb-dispensary']);
  }
});

test('changed bytes, a borrowed road or scope, and another building are refused', async () => {
  const bytes = await read(towns + 'alderreach-pair.json.gz'), pair = JSON.parse(bytes), other = JSON.parse(await read(towns + 'willowford-pair.json.gz'));
  const refuses = (candidate, reason, pairSha256) => {
    const raw = Buffer.isBuffer(candidate) ? candidate : Buffer.from(JSON.stringify(candidate));
    assert.throws(() => receiveGardenCourtTown(raw, { pairSha256: pairSha256 ?? sha(raw) }), reason);
  };
  refuses(bytes, /not the pinned pair/, pins.willowford);
  refuses({ ...pair, scope: other.scope }, /different site/);
  refuses({ ...pair, paving: other.paving }, /road must follow/);
  refuses({ ...pair, paving: pair.placement }, /road must follow/);
  refuses(await read('athenaeum-temperate-towns-266/artifacts/b4d362c2874079bd2ec6a9eb25c662e4162036f093ea0086da752f5c452b0309'), /only this exact infirmary/);
  refuses(await read('forest-lumberyard-forest-towns/elderreach-pair.json.gz'), /only this exact infirmary/);
});
