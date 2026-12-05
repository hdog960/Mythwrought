import { compileRewardSites } from '../forgotten-depths/rewards.mjs';
import { createMobSourceRevision } from '../mobs/source-edit-epoch.mjs';

export function createForgottenDepthsRewardSites({ world, readPlayer, resident, isCurrent }) {
  const { graph, geometry, furnishing, binding, roomAt } = world.forgottenDepthsLayout;
  const rewards = compileRewardSites(graph, geometry, furnishing, binding);
  const byRoom = new Map(rewards.rows.map(site => [site.roomId, site]));
  const sourceEpoch = createMobSourceRevision(world);
  const revision = () => graph.digest + '/' + sourceEpoch();
  const read = (...cell) => resident(cell) ? world.get(...cell) : null;

  function proposal(dungeon) {
    const player = isCurrent() ? readPlayer() : null;
    const room = roomAt(player);
    const site = room && byRoom.get(room.id);
    if (!site || !resident(room.cell)) return null;
    const floor = room.cell[1];
    const feet = Math.abs(player.feet - floor) < .001 ? floor : player.feet;
    const event = { ...binding.identity, rewardId: site.id, player: [player.x, feet, player.z], revision: revision() };
    const result = rewards.proposal(dungeon, event, read, revision);
    return result.request ? { site, request: result.request } : null;
  }

  return { proposal };
}
