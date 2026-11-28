// Loopback proof for reaching a composed view through the stock New World button.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export async function prepareAdmissionRehearsal({ release, pins, seed, V, source, gameplayIdentity }) {
  const load = file => import(pathToFileURL(resolve(release, 'src', file)).href);
  const [{ DEFAULT_WORLD_SEED, SELECTED_SEED_KEY, worldSlotKey }, { V8_STORAGE_PREFIX }] = await Promise.all([
    load('seeds.mjs'), load('manual-biomes/mountain-v8-isolated-storage.mjs')
  ]);
  const historical = new V.VoxelWorld(DEFAULT_WORLD_SEED), point = [4, 17, 5];
  assert.ok(historical.set(...point, V.BLOCK.WOOD));
  const oldSlot = worldSlotKey(DEFAULT_WORLD_SEED), oldBytes = JSON.stringify(historical.save());
  const newSlot = V8_STORAGE_PREFIX + worldSlotKey(seed), marker = 'mythwrought-world-ascension-admission-proof:' + seed;
  const gameplayKey = 'mythwrought-wa-candidate-edits-v1:' + seed;
  const profile = JSON.stringify({ kind: 'mythwrought-world-ascension-admission-proof', version: 1, seed, sources: pins });
  const query = '?production-ui=1&world-ascension-admission-proof=1';
  const optedIn = "location.hostname==='127.0.0.1'&&new URLSearchParams(location.search).has('world-ascension-admission-proof')";
  const boot = '  function loadWorld(seed){', saved = "    if(!stored.ok)throw Error('New world save not verified: '+stored.reason);";
  assert.equal(source.split(boot).length, 2);
  assert.equal(source.split(saved).length, 2);
  let injected = source.replace(boot, boot + `
    if(${optedIn}&&seed===${seed}&&rawStorage.getItem(${JSON.stringify(marker)})===${JSON.stringify(profile)}){
      ${gameplayIdentity ? `return openCandidateGameplay(${JSON.stringify(gameplayIdentity)},rawStorage,${JSON.stringify(gameplayKey)});` :
        'storageReadOnly=true;\n      return loadCompositionFixture(seed);'}
    }`).replace(saved, saved + `
    if(${optedIn}&&next===${seed}){
      rawStorage.setItem(${JSON.stringify(marker)},${JSON.stringify(profile)});
      if(rawStorage.getItem(${JSON.stringify(marker)})!==${JSON.stringify(profile)})throw Error('Candidate proof receipt changed');
    }`);
  if (gameplayIdentity) {
    const save = '  function saveOriginal(){';
    assert.equal(injected.split(save).length, 2);
    injected = "import {openCandidateGameplay,saveCandidateGameplay} from '/__wa/candidate-gameplay-source.mjs';\n" +
      injected.replace(save, save + `
    if(!storageReadOnly){
      const candidateSaved=saveCandidateGameplay(world);
      if(candidateSaved!==null){
        if(candidateSaved){changed=false;saveHealth.textContent='Verified loopback candidate edits.';}
        else {storageReadOnly=true;saveHealth.textContent='Loopback candidate edits could not be verified.';}
        return candidateSaved;
      }
    }`);
  }

  async function prepare(context) {
    await context.addInitScript(({ oldSlot, oldBytes, selected, oldSeed, seed }) => {
      if (localStorage.getItem(selected) === null) {
        localStorage.setItem(oldSlot, oldBytes);
        localStorage.setItem(selected, String(oldSeed));
      }
      const random = crypto.getRandomValues.bind(crypto);
      crypto.getRandomValues = values => {
        if (window.__waSelectProofSeed && values instanceof Int32Array && values.length === 1) {
          window.__waSelectProofSeed = false;
          values[0] = seed;
          return values;
        }
        return random(values);
      };
    }, { oldSlot, oldBytes, selected: SELECTED_SEED_KEY, oldSeed: DEFAULT_WORLD_SEED, seed });
  }

  async function start(page, url) {
    await page.goto(url + query);
    const old = await page.waitForFunction(seed => window.__mythwroughtTest?.m5ObservedPose()?.seed === seed,
      DEFAULT_WORLD_SEED, { timeout: 30000 });
    await old.dispose();
    assert.equal(await page.evaluate(point => window.__mythwroughtTest.block(...point), point), V.BLOCK.WOOD);
    assert.equal(await page.evaluate(marker => localStorage.getItem(marker), marker), null);
    assert.equal(await page.locator('#newWorld').count(), 1);
    const dialogs = [];
    page.on('dialog', async dialog => { dialogs.push(dialog.message()); await dialog.accept(); });
    await page.evaluate(() => { window.__waSelectProofSeed = true; });
    if (!await page.locator('#newWorld').isVisible()) await page.locator('#menu').click();
    await page.locator('#newWorld').click();
    const created = await page.waitForFunction(({ seed, marker, profile }) =>
      window.__mythwroughtTest?.m5ObservedPose()?.seed === seed && localStorage.getItem(marker) === profile,
    { seed, marker, profile }, { timeout: 45000 });
    await created.dispose();
    assert.equal(dialogs.length, 1);
    assert.match(dialogs[0], /^CREATE NEW WORLD /);
    const original = await readStorage(page);
    assert.equal(original[0], oldBytes);
    assert.equal(original[2], profile);
    assert.ok(original[1]);
    await page.reload();
    if (gameplayIdentity) assert.equal(await page.evaluate(key => localStorage.getItem(key), gameplayKey), null);
    return original;
  }

  const readStorage = page => page.evaluate(keys => [
    ...keys.map(key => localStorage.getItem(key)),
    Object.keys(localStorage).filter(key => key.includes('-world-')).sort().map(key => [key, localStorage.getItem(key)])
  ], [oldSlot, newSlot, marker]);
  async function verify(page, original) {
    assert.deepEqual(await readStorage(page), original);
    return { originalSeed: DEFAULT_WORLD_SEED, newSeed: seed, usedStockNewWorld: true, coldReopened: true,
      historicalSha256: createHash('sha256').update(original[0]).digest('hex'),
      releaseSaveSha256: createHash('sha256').update(original[1]).digest('hex'),
      proofReceiptSha256: createHash('sha256').update(original[2]).digest('hex') };
  }

  return { injected, prepare, start, verify, gameplayKey, historicalPoint: point, historicalSeed: DEFAULT_WORLD_SEED };
}
