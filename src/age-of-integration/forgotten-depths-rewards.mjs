import { compileRewardSites } from '../forgotten-depths/rewards.mjs';
import { createMobSourceRevision } from '../mobs/source-edit-epoch.mjs';
import { claimPreview, known } from '../age-of-artifice/lr/loot.mjs';
import { boneArchitectReward } from '../age-of-artifice/lr/bone-architect-reward.mjs';
import { forbiddenArchivistReward } from '../age-of-artifice/lr/forbidden-archivist-reward.mjs';
import { forgottenDepthsRelics, forgottenDepthsRelicTables } from '../age-of-artifice/lr/forgotten-depths-relics.mjs';
import { shatteredConclaveSecret } from '../age-of-artifice/lr/shattered-conclave-secret.mjs';
import { sunkenTreasurySecret } from '../age-of-artifice/lr/sunken-treasury-secret.mjs';
import { vaultKeeperReward } from '../age-of-artifice/lr/vault-keeper-reward.mjs';
import { emptyStarterInventory, validPrivateInventory } from './private-inventory-ports.mjs';

const source = 'artifice:loot:dungeon-site';
const tables = new Map([sunkenTreasurySecret, shatteredConclaveSecret, boneArchitectReward, vaultKeeperReward, forbiddenArchivistReward,
  ...forgottenDepthsRelicTables]
  .map(table => [table.sourceRef, table]));
const relicLimits = new Map(forgottenDepthsRelics.map(({ id, stackMax }) => [id, stackMax]));
const dungeonItems = [...known, ...relicLimits.keys()];
const kind = 'dungeon-reward-taken';
const same = (left, right) => JSON.stringify(left) === JSON.stringify(right);

export function createForgottenDepthsRewardSites({ world, readPlayer, resident, isCurrent }) {
  const { graph, geometry, furnishing, binding, roomAt } = world.forgottenDepthsLayout;
  const rewards = compileRewardSites(graph, geometry, furnishing, binding);
  const byRoom = new Map(rewards.rows.map(site => [site.roomId, site]));
  const byId = new Map(rewards.rows.map(site => [site.id, site]));
  const sourceEpoch = createMobSourceRevision(world);
  const revision = () => graph.digest + '/' + sourceEpoch();
  const read = (...cell) => resident(cell) ? world.get(...cell) : null;

  function proposal(dungeon, requiresTable = false) {
    const player = isCurrent() ? readPlayer() : null;
    const room = roomAt(player);
    const site = room && byRoom.get(room.id);
    if (!site || requiresTable && !tables.has(site.sourceRef) || !resident(room.cell) ||
        Math.hypot(player.x - site.cell[0] - .5, player.z - site.cell[2] - .5) > 1.25) return null;
    const floor = room.cell[1];
    const feet = Math.abs(player.feet - floor) < .001 ? floor : player.feet;
    const event = { ...binding.identity, rewardId: site.id, player: [player.x, feet, player.z], revision: revision() };
    const result = rewards.proposal(dungeon, event, read, revision);
    return result.request ? { site, request: result.request } : null;
  }

  function interaction(dungeon) {
    return proposal(dungeon, true);
  }

  function award(site, table, inventory, claimed) {
    const event = { authority: 'isolated-preview', sourceRef: site.sourceRef, claimId: site.claimId,
      seed: site.seed, expectedRevision: inventory.revision };
    const capacity = { ...inventory.capacity };
    for (const { itemId } of table.entries) {
      if (relicLimits.has(itemId)) capacity[itemId] ??= relicLimits.get(itemId);
    }
    const result = claimPreview({ ...inventory, capacity, claimed }, event, table, dungeonItems, [table.sourceRef]);
    if (!result.ok) return null;
    const { revision, stock } = result.state;
    return { inventory: { revision, stock, capacity }, awards: result.receipt.awards };
  }

  function settlementRecord(site, sourceRevision, number) {
    return { claimId: site.claimId, fullKey: site.fullKey, sourceRef: site.sourceRef,
      sourceRevision, status: 'committed', receiptId: 'gi2:' + number };
  }

  function settle(request, dungeon, inventory) {
    const offer = interaction(dungeon);
    if (!offer || request.attemptId !== offer.site.id || request.evidence !== JSON.stringify(offer.request)) return null;
    const { site } = offer, table = tables.get(site.sourceRef);
    const result = award(site, table, inventory ?? emptyStarterInventory, dungeon.claimedRewards.map(id => byId.get(id).claimId));
    if (!result) return null;
    const receipt = settlementRecord(site, offer.request.sourceRevision, request.expectedRevision + 1);
    const applied = rewards.reflectCommitted(dungeon, site.id, receipt, value => value === receipt);
    if (!applied.changed) return null;
    return { dungeon: applied.state, inventory: result.inventory, claim: site.claimId,
      outcome: JSON.stringify({ kind, rewardId: site.id, tableId: table.id, receipt, awards: result.awards }) };
  }

  function verifiedSnapshot(dungeon, inventory, aggregate) {
    if (!validPrivateInventory(inventory)) return false;
    const records = new Map(), claimed = [];
    let recovered = emptyStarterInventory;
    for (const entry of aggregate.receipts) {
      if (entry.request.source !== source) continue;
      const site = byId.get(entry.request.attemptId), table = tables.get(site?.sourceRef);
      if (!table || records.has(site.claimId) || entry.claim !== site.claimId) return false;
      const observation = JSON.parse(entry.request.evidence);
      const epoch = observation.sourceRevision;
      if (typeof epoch !== 'string' || !epoch.startsWith(graph.digest + '/') ||
          !/^(?:0|[1-9][0-9]{0,15})$/.test(epoch.slice(graph.digest.length + 1)) ||
          !same(observation, { authority: 'dungeon-proposal', identity: binding.identity, claimId: site.claimId,
            fullKey: site.fullKey, sourceRef: site.sourceRef, seed: site.seed, rewardId: site.id, sourceRevision: epoch })) return false;
      const receipt = settlementRecord(site, epoch, entry.revision);
      const result = award(site, table, recovered, claimed);
      if (!result || entry.outcome !== JSON.stringify({ kind, rewardId: site.id, tableId: table.id, receipt, awards: result.awards }))
        return false;
      recovered = result.inventory;
      records.set(site.claimId, receipt);
      claimed.push(site.claimId);
    }
    if (records.size !== dungeon.claimedRewards.length || !same(inventory, records.size ? recovered : undefined)) return false;
    const restored = rewards.restore(dungeon, id => records.get(id), receipt => records.get(receipt.claimId) === receipt);
    return same(restored.claimedRewards, dungeon.claimedRewards);
  }

  return { source, proposal, interaction, settle, verifiedSnapshot };
}
