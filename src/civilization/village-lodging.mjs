import { commitSharedLodging, readPrivateCreatureRoster } from '../age-of-integration/private-roster-adoption.mjs';
import { mountainV8DatabaseFactory } from '../manual-biomes/mountain-v8-isolated-storage.mjs';
import { createMobSourceRevision } from '../mobs/source-edit-epoch.mjs';
import { collides } from '../voxel.mjs';
import { readLodgingPolicy } from './lodging-policy.mjs';
import { combinedVillagePlacementScope } from './service-placement.mjs';
import { tradePlacementTransform } from './trade-materializer.mjs';

function mountedBed(world, policy, room) {
  const bed = world.pack5Layer?.cell(room.bed);
  return bed?.symbolicId === policy.bedAsset && bed.variant === room.variant && bed.rotation === room.rotation &&
    bed.anchor?.every((coordinate, axis) => coordinate === room.bed[axis]);
}

// One stay binds the original room ID, including rooms with several beds.
// Additional beds have no separate price, ledger identity or stay.
export const guestBeds = room => [room, ...(room.extraBeds ?? [])];

export function inspectVillageGuestRooms(world, plot) {
  const policy = plot && readLodgingPolicy(plot);
  if (!policy) return null;
  const move = tradePlacementTransform(policy, plot);
  const place = bed => ({ ...bed, bed: move(bed.bed), stance: move(bed.stance, 0),
    rotation: (bed.rotation + plot.turns) % 4 });
  const placeRoom = room => room.extraBeds ?
    { ...place(room), extraBeds: room.extraBeds.map(place) } : place(room);
  const rooms = policy.rooms.map(placeRoom);
  // Keep checking the physical beds in staff and common areas. Only rooms
  // in the lodging policy's guest list can be offered or bound to a stay.
  const nonGuestRooms = policy.nonGuestRooms?.map(placeRoom);
  return rooms.concat(nonGuestRooms ?? []).every(room => guestBeds(room).every(bed => {
    const [x, feet, z] = bed.stance;
    return mountedBed(world, policy, bed) && !collides(world, x, feet, z) && collides(world, x, feet - .002, z);
  })) ? { policy, rooms, ...(nonGuestRooms && { nonGuestRooms }) } : null;
}

export async function openVillageLodging(ports, { scope, placement }, plots, reception) {
  const plot = plots.find(entry => entry.canonicalId === reception?.canonicalId && entry.sourceVersion === reception.sourceVersion);
  const world = ports.getWorld();
  const inspection = inspectVillageGuestRooms(world, plot);
  if (!inspection || !ports.isCurrent()) return null;
  const { policy, rooms } = inspection;
  const revision = createMobSourceRevision(world);
  const reference = placement.request.evidence;
  const host = { indexedDB: mountainV8DatabaseFactory(ports.indexedDB), scope: combinedVillagePlacementScope(scope),
    seed: scope.seed, isCurrent: ports.isCurrent };
  const boundRoom = room => ({ placementReference: reference, canonicalId: policy.canonicalId,
    sourceVersion: policy.sourceVersion, room: room.id });
  const mounted = room => guestBeds(room).every(bed => mountedBed(world, policy, bed));
  const present = () => ports.isCurrent() && ports.canTrade?.() === true;
  const checkIn = room => {
    if (!present() || !mounted(room)) return null;
    const person = reception.observe();
    return person && { binding: boundRoom(room), sourceRevision: person.sourceRevision };
  };
  const atBed = room => {
    if (!present() || !mounted(room)) return null;
    const player = ports.readPlayer();
    if (!player?.onGround || !guestBeds(room).some(({ stance }) =>
        Math.hypot(player.x - stance[0], player.z - stance[2]) <= .45 && Math.abs(player.feet - stance[1]) <= .025) ||
        collides(world, player.x, player.feet, player.z) ||
        !collides(world, player.x, player.feet - .002, player.z)) return null;
    return { binding: boundRoom(room), sourceRevision: revision() };
  };
  let saved = await readPrivateCreatureRoster(host);
  if (!saved.ok || !ports.isCurrent()) return null;
  const readStay = () => {
    const binding = saved.lodging?.stay?.binding;
    return binding?.placementReference === reference && binding.canonicalId === policy.canonicalId &&
      binding.sourceVersion === policy.sourceVersion ? rooms.find(room => room.id === binding.room) : null;
  };
  async function use(room, rest) {
    const result = await commitSharedLodging({ ...host, rest, readSiteAction: stay => rest ?
      stay?.binding.room === room.id && atBed(room) : checkIn(room) });
    saved = await readPrivateCreatureRoster(host);
    return result;
  }
  return Object.freeze({
    readOffer() {
      if (readStay() || !present() || !reception.observe()) return null;
      const available = rooms.filter(mounted).map(({ id, label }) => ({ id, label }));
      return available.length ? { label: policy.label, rooms: available, tariff: policy.tariff,
        book: id => {
          const room = rooms.find(value => value.id === id);
          return room ? use(room, false) : Promise.resolve({ ok: false, state: 'lodging-unavailable' });
        } } : null;
    },
    readRest() {
      const room = readStay();
      return room && atBed(room) ? { label: room.label, use: () => use(room, true) } : null;
    },
  });
}
