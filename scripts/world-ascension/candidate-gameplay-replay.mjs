import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { rehearseCandidateDepthTravel } from './candidate-depth-travel.mjs';

export async function rehearseCandidateGameplay(page, rehearsal, targets, V, seed, { settleTimeout = 30000 } = {}) {
  const { gameplayKey, historicalPoint, historicalSeed } = rehearsal;
  const candidateSlot = () => page.evaluate(key => localStorage.getItem(key), gameplayKey);
  const readBlock = point => page.evaluate(point => window.__mythwroughtTest.block(...point), point);
  const closeMenu = async () => {
    if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').click();
  };
  async function waitForSeed(expected) {
    const ready = await page.waitForFunction(seed => window.__mythwroughtTest?.m5ObservedPose()?.seed === seed &&
      window.__mythwroughtTest.snapshot().graphics.shaderReady, expected, { timeout: 30000 });
    await ready.dispose();
  }
  async function switchWorld(expected) {
    if (!await page.locator('#switchWorld').isVisible()) await page.locator('#menu').click();
    await page.locator('#seedInput').fill(String(expected));
    await page.locator('#switchWorld').click();
    await waitForSeed(expected);
    await closeMenu();
  }
  function editRows(raw) {
    const { payload, checksum } = JSON.parse(raw);
    assert.equal(typeof checksum, 'string');
    const stored = JSON.parse(payload);
    assert.equal(stored.world.seed, seed);
    return stored.world.edits;
  }
  function durableEdit(raw, point, id) {
    const rows = editRows(raw);
    assert.ok(rows.some(row => row.join(',') === [...point, id].join(',')));
    return rows;
  }
  const observed = [];
  for (const target of targets) {
    const { point, camera, id, replace, placeOnly } = target, key = point.join(',');
    assert.equal(await readBlock(point), id, target.name);
    const start = await page.evaluate(({ point, aim, camera }) => {
      const api = window.__mythwroughtTest, d = document.querySelector('#scene').dataset;
      api.teleportCave(...camera);
      api.aimAt(...(aim ?? point));
      return Number(d.renderedFrames ?? 0);
    }, target);
    const ready = await page.waitForFunction(({ key, start, placeOnly, camera: [x, , z] }) => {
      const d = document.querySelector('#scene').dataset, pose = window.__mythwroughtTest.m5ObservedPose();
      const center = Math.floor(x / 16) + ',' + Math.floor(z / 16);
      return d[placeOnly ? 'targetPlace' : 'targetBlock'] === key && pose.onGround && Number(d.renderedFrames) > start + 4 &&
        (d.chunkCenter === center || d.chunkCenter?.startsWith(center + '|') || d.chunkCenter?.startsWith(center + ':')) &&
        Number(d.pendingChunks) === 0;
    }, { key, start, camera, placeOnly }, { timeout: settleTimeout }).catch(async error => {
      const observation = await page.evaluate(() => {
        const api = window.__mythwroughtTest, d = document.querySelector('#scene').dataset;
        return { pose: api.m5ObservedPose(), center: d.chunkCenter, frame: d.renderedFrames, pending: d.pendingChunks,
          block: d.targetBlock, place: d.targetPlace, scenery: d.nonblockTarget, physical: api.heightTarget() };
      });
      throw Error('Candidate target did not settle ' + JSON.stringify({ target, start, observation }), { cause: error });
    });
    await ready.dispose();
    const before = await page.locator('#scene').getAttribute('data-mesh-edit-batches');
    if (!placeOnly) {
      await page.locator('#dig').click();
      assert.equal(await readBlock(point), V.BLOCK.AIR, target.name);
      durableEdit(await candidateSlot(), point, V.BLOCK.AIR);
    }
    let settledId = V.BLOCK.AIR;
    if (replace || placeOnly) {
      const placement = await page.waitForFunction(key => document.querySelector('#scene').dataset.targetPlace === key,
        key, { timeout: 10000 });
      await placement.dispose();
      await page.locator('[data-block="3"]').click();
      await page.locator('#place').click();
      settledId = V.BLOCK.STONE;
      assert.equal(await readBlock(point), settledId, target.name);
      durableEdit(await candidateSlot(), point, settledId);
    }
    const repeatProof = target.repeat ? await replayBoundaryEdits(target, settledId) : null;
    const result = await page.evaluate(() => {
      const canvas = document.querySelector('#scene'), d = canvas.dataset;
      return { batches: Number(d.meshEditBatches), editOwners: d.lastEditedChunks.split(';').filter(Boolean),
        owners: Number(d.loadedChunks), upperOwners: Number(d.upperGpuOwners), error: canvas.getContext('webgl2').getError() };
    });
    assert.ok(result.batches >= Number(before) + 1 + (replace ? 1 : 0), target.name);
    const residency = target.residentLimit ?? (placeOnly ? 27 : 25);
    assert.ok(result.editOwners.length > 0 && result.owners <= residency && result.upperOwners <= 8, target.name);
    assert.equal(result.error, 0, target.name);
    let travelProof;
    if (target.travel) {
      const raw = await candidateSlot();
      travelProof = await rehearseCandidateDepthTravel(page, target.travel, residency);
      assert.equal(await candidateSlot(), raw);
    }
    observed.push({ ...target, settledId, ...result, ...(repeatProof ? { repeatProof } : {}), ...(travelProof ? { travelProof } : {}) });
  }
  const saved = await candidateSlot(), editCount = durableEdit(saved, observed[0].point, observed[0].settledId).length;
  assert.equal(editCount, targets.length);
  async function verifyCandidate() {
    for (const { point, settledId, name } of observed) assert.equal(await readBlock(point), settledId, name);
    assert.equal(await candidateSlot(), saved);
  }
  async function replayBoundaryEdits(target, id) {
    const { point, repeat, editOwners, residentLimit } = target, key = point.join(',');
    const initial = await candidateSlot(), expectedOwners = [...editOwners].sort();
    const changed = [];
    const measure = () => page.evaluate(() => {
      const api = window.__mythwroughtTest, snapshot = api.snapshot(), d = document.querySelector('#scene').dataset;
      return { batches: snapshot.editMeshBatches, keys: [...snapshot.lastEditMeshKeys].sort(),
        owners: snapshot.chunks.length, vertices: Number(d.renderedMeshVertices) };
    });
    const first = await measure();
    assert.deepEqual(first.keys, expectedOwners);
    assert.equal(first.owners, residentLimit);
    async function act(field, button, material) {
      const ready = await page.waitForFunction(({ field, key }) => document.querySelector('#scene').dataset[field] === key,
        { field, key }, { timeout: 15000 });
      await ready.dispose();
      await page.locator(button).click();
      assert.equal(await readBlock(point), material);
      const sample = await measure();
      assert.deepEqual(sample.keys, expectedOwners);
      assert.equal(sample.owners, residentLimit);
      assert.equal(sample.batches, first.batches + changed.length + 1);
      changed.push(sample);
    }
    for (let cycle = 0; cycle < repeat; cycle++) {
      await act('targetBlock', '#dig', V.BLOCK.AIR);
      const without = editRows(await candidateSlot());
      assert.ok(without.every(row => row.slice(0, 3).join(',') !== key));
      await act('targetPlace', '#place', id);
      assert.equal(await candidateSlot(), initial);
    }
    return { first, changed, exactReplacementSave: true };
  }
  await page.reload();
  await waitForSeed(seed);
  await closeMenu();
  await verifyCandidate();
  await switchWorld(historicalSeed);
  assert.equal(await readBlock(historicalPoint), V.BLOCK.WOOD);
  assert.equal(await candidateSlot(), saved);
  await switchWorld(seed);
  await verifyCandidate();
  return { observed, editCount, coldReopened: true, historicalSwitchRoundTrip: true,
    saveSha256: createHash('sha256').update(saved).digest('hex') };
}
