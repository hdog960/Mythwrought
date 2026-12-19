import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createObservationCatalog } from '../../src/navigation00/navigation-observation-catalog.mjs';

const [production, ...extra] = process.argv.slice(2);
assert.ok(production && !extra.length, 'Pass the pinned Home Screen production checkout');
const head = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: production, encoding: 'utf8' }).trim();
assert.equal(head, '9f4d86074f65a98d7bbbbf447a20805d2ddf5a6f');
assert.equal(execFileSync('git', ['status', '--porcelain'], { cwd: production, encoding: 'utf8' }), '');
const { createObservationCatalog: openProduction } = await import(pathToFileURL(resolve(production,
  'src/navigation00/navigation-observation-catalog.mjs')));

const source = new URL('../../docs/developer-checkpoints/evidence/2026-12-04/v303-cinnabar-town-identity-browser.json', import.meta.url);
const { seed, townIdentity: { town, market } } = JSON.parse(await readFile(source, 'utf8'));
const bytes = new Map();
const storage = { getItem: key => bytes.get(key) ?? null, setItem: (key, value) => bytes.set(key, value) };
const discovery = { seen: new Set(['0,0', '1,0']), has: () => true };
const options = { seed, storage, discovery };
const witnessed = { witnessed: true };
const cave = { id: 'cave-rollback', kind: 'cave', x: 1, y: -4, z: 1 };
const alpine = { id: 'alpine-rollback', kind: 'alpine', x: 5, y: 9, z: 1 };

const productionMap = openProduction(options);
assert.ok(productionMap.observeTile(0, 0, '#abcdef', 7, witnessed));
assert.ok(productionMap.observeLandmark(cave, witnessed));
assert.ok(productionMap.flush());
const legacyBeforeUpgrade = storage.getItem(productionMap.key);

const updated = createObservationCatalog(options);
assert.ok(updated.observeLandmark(town, witnessed));
assert.ok(updated.observeLandmark(market, witnessed));
assert.ok(updated.flush());
assert.equal(storage.getItem(productionMap.key), legacyBeforeUpgrade);
const extended = storage.getItem(updated.landmarkKey);

const rolledBack = openProduction(options);
assert.equal(rolledBack.readOnly, false);
assert.equal(rolledBack.height(0, 0), 7);
assert.deepEqual(rolledBack.visible().map(mark => mark.id), [cave.id]);
assert.ok(rolledBack.observeTile(1, 0, '#123456', 9, witnessed));
assert.ok(rolledBack.observeLandmark(alpine, witnessed));
assert.ok(rolledBack.flush());
assert.equal(storage.getItem(updated.landmarkKey), extended);

const reopened = createObservationCatalog(options);
assert.equal(reopened.height(1, 0), 9);
const actual = reopened.visible();
assert.deepEqual(actual.map(mark => mark.id), [cave.id, alpine.id, town.id, market.id]);
assert.deepEqual(actual.slice(2), [town, market]);
console.log(JSON.stringify({ productionHead: head, seed, legacyKey: reopened.key, extendedKey: reopened.landmarkKey,
  originalObservationSha256: createHash('sha256').update(legacyBeforeUpgrade).digest('hex'),
  legacyBytesPreservedDuringUpgrade: true, readAndWriteDuringRollback: true, rollbackTileRetained: true,
  landmarksAfterReturningToCandidate: actual }, null, 2));
