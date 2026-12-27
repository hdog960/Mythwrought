import { gatewayBlueprint } from '../aetherwilds/gateway.mjs';
import { saveFingerprint } from '../persistence.mjs';
import { BLOCK } from '../voxel.mjs';

const source = { reserve: 'aetherwilds:ore-reservation', recover: 'aetherwilds:ore-settlement' };
const items = new Set(['veil-metal', 'luminal-stone']);
const oreCells = gatewayBlueprint().cells.filter(cell =>
  items.has(cell.material) && (cell.x !== 0 || cell.z !== 0));
const sameCell = (a, b) => a.length === 3 && b.length === 3 && a.every((value, axis) => value === b[axis]);
const empty = () => ({ mined: [], pending: null });
const fingerprint = data => saveFingerprint(JSON.stringify(data));

export function isAetherwildsRecipeOre(site, [x, y, z], symbol) {
  return typeof symbol === 'string' && oreCells.some(cell => symbol === 'aw:' + cell.material &&
    x === site.origin.x + cell.x && y === site.origin.y + cell.y && z === site.origin.z + cell.z);
}

export function createPrivateAetherwildsOre({ site, actorId, observeOre, readDurableWorld, currentIsAir }) {
  const cells = new Map(oreCells.map(({ x, y, z, material }) => {
    const cell = [x + site.origin.x, y + site.origin.y, z + site.origin.z];
    return [cell.join(','), material];
  }));
  function expected(cell) {
    const sighting = observeOre(cell);
    const item = cells.get(cell.join(','));
    if (!item || sighting?.symbol !== 'aw:' + item) return null;
    const before = readDurableWorld(true);
    if (!before || before.edits.some(edit => sameCell(edit.slice(0, 3), cell))) return null;
    const edits = [...before.edits, [...cell, BLOCK.AIR]]
      .sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
    return { cell, item, terrain: sighting.revision, before: fingerprint(before),
      after: fingerprint({ ...before, edits }) };
  }
  function readSaved(pending) {
    const saved = readDurableWorld();
    if (!saved) return null;
    const savedHash = fingerprint(saved);
    const edit = saved.edits.find(edit => sameCell(pending.cell, edit.slice(0, 3)));
    if (savedHash === pending.after && edit?.[3] === BLOCK.AIR) return 'mined';
    if (savedHash === pending.before && !edit && !currentIsAir(pending.cell)) return 'untouched';
    return null;
  }
  function validate(ore) {
    if (!ore || Object.keys(ore).length !== 2 || !Array.isArray(ore.mined) ||
        !ore.mined.every(key => cells.has(key)) || new Set(ore.mined).size !== ore.mined.length) return false;
    const pending = ore.pending;
    return pending === null || pending && Object.keys(pending).length === 5 &&
      Array.isArray(pending.cell) && pending.cell.length === 3 && pending.cell.every(Number.isSafeInteger) &&
      pending.item === cells.get(pending.cell.join(',')) && items.has(pending.item) &&
      !ore.mined.includes(pending.cell.join(',')) && Number.isSafeInteger(pending.terrain) && pending.terrain >= 0 &&
      /^[0-9a-f]{8}$/.test(pending.before) && /^[0-9a-f]{8}$/.test(pending.after) && pending.before !== pending.after;
  }
  const binds = (request, pending, revision) => request.evidence === JSON.stringify(pending) &&
    request.sourceRevision === revision && request.attemptId === String(request.expectedRevision + 1);
  function plan(request, state) {
    const ore = state.ore ?? empty();
    if (request.source === source.reserve) {
      const { cell } = JSON.parse(request.evidence);
      if (ore.pending || !Array.isArray(cell) || cell.length !== 3 || !cells.has(cell.join(',')) ||
          ore.mined.includes(cell.join(','))) return null;
      const pending = expected(cell);
      if (!pending || !binds(request, pending, 'terrain:' + pending.terrain)) return null;
      return { claim: site.id + ':reserve:' + request.attemptId,
        state: JSON.stringify({ ...state, ore: { ...ore, pending } }),
        outcome: JSON.stringify({ pending: true, cell }) };
    }
    const pending = ore.pending;
    if (request.source !== source.recover || !pending) return null;
    const saved = readSaved(pending);
    if (!saved || !binds(request, pending, 'world:' + (saved === 'mined' ? pending.after : pending.before))) return null;
    const mined = saved === 'mined';
    const key = pending.cell.join(',');
    const inventory = mined ? { ...state.inventory, [pending.item]: (state.inventory[pending.item] ?? 0) + 1 } : state.inventory;
    return { claim: site.id + (mined ? ':ore:' + key.replaceAll(',', ':') : ':cancel:' + request.attemptId),
      state: JSON.stringify({ ...state, inventory, ore: { mined: mined ? [...ore.mined, key] : ore.mined, pending: null } }),
      outcome: JSON.stringify({ item: pending.item, cell: pending.cell, quantity: Number(mined) }) };
  }
  const request = (snapshot, type, pending, revision) => ({
    actorId, source: type, expectedRevision: snapshot.revision, attemptId: String(snapshot.revision + 1),
    sourceRevision: revision, evidence: JSON.stringify(pending),
  });
  async function commitOre(owner, type, propose) {
    const attempts = 8;
    for (let attempt = 0; attempt < attempts; attempt++) {
      const snapshot = await owner.read();
      if (!snapshot.ok) return snapshot;
      const state = JSON.parse(snapshot.state);
      const proposal = propose(state);
      if (!proposal.pending) return proposal;
      // The health owner reserves two consecutive revisions for its action
      // and clearance. Re-read both terrain and journal after it finishes.
      if (!state.healthPending) {
        const result = await owner.commit(request(snapshot, type, proposal.pending, proposal.revision));
        if (result.reason !== 'stale-revision') return result;
      }
      if (attempt + 1 < attempts) await new Promise(resolve => setTimeout(resolve, 25));
    }
    return { ok: false, reason: 'ore-transaction-busy' };
  }
  async function recover(owner) {
    const result = await commitOre(owner, source.recover, state => {
      const pending = state.ore?.pending;
      if (!pending) return { ok: true };
      const saved = readSaved(pending);
      if (!saved) return { ok: false, reason: 'ore-save-needs-recovery' };
      return { pending, revision: 'world:' + (saved === 'mined' ? pending.after : pending.before) };
    });
    if (result.reason === 'ore-transaction-busy') return { ok: false, reason: 'ore-save-needs-recovery' };
    return result.reason === 'missing-profile' ? { ok: true } : result;
  }
  async function harvest(owner, cell, mine) {
    const inProgress = await recover(owner);
    if (!inProgress.ok) return inProgress;
    const reserved = await commitOre(owner, source.reserve, state => {
      if (state.ore?.pending) return { ok: false, reason: 'ore-save-needs-recovery' };
      const pending = expected(cell);
      return pending ? { pending, revision: 'terrain:' + pending.terrain } : { ok: false, reason: 'ore-unavailable' };
    });
    if (!reserved.ok) return reserved;
    const pending = JSON.parse(reserved.receipt.request.evidence);
    // The original action may become unavailable while the reservation is
    // committed. Only its exact durable voxel edit can settle the reward.
    if (!reserved.replayed && JSON.stringify(expected(cell)) === JSON.stringify(pending)) mine();
    const settled = await recover(owner);
    return settled.ok ? settled : { ok: false, reason: 'ore-save-needs-recovery' };
  }
  return Object.freeze({
    oreCounts(mined) {
      return mined.reduce((counts, key) => {
        const item = cells.get(key);
        counts[item] = (counts[item] ?? 0) + 1;
        return counts;
      }, {});
    },
    validate, handles: value => value === source.reserve || value === source.recover,
    plan, recover, harvest,
  });
}
