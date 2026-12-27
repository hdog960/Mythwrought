import { PACK5_BUILDER_CATALOG } from '../../src/pack5-integration/catalog.mjs';
import { authoredLampMount } from './native-hearth-overlay.mjs';
import assert from 'node:assert/strict';
import { resolveManualFivePackAsset } from '../../src/builder-assets/manual-five-pack.mjs';
import { readOriginalMarketFixtures } from '../../src/civilization/original-trade-shop-fixtures.mjs';
import { housePositions } from '../../src/civilization/hearth-materializer.mjs';
import { readOriginalTradeRouteTargets, tradePlacementTransform } from '../../src/civilization/trade-materializer.mjs';
import { createM7MobCollisionReader } from '../../src/mobs/ecosystem-world-geometry.mjs';
import { findRoute } from '../../src/mobs/navigation.mjs';
import { createWorldQuery } from '../../src/mobs/world-query.mjs';
import { waterImmersion } from '../../src/physics.mjs';
import { runtimeSectionForY } from '../../src/world-height.mjs';
import { ELDERWOOD_WORKERS } from '../../src/world-ascension/aetherwilds-workplace-actors.mjs';
import { traceOriginalHearthRoutes } from './original-hearth-routes.mjs';
import { walkResidentRoute } from './resident-route-traversal.mjs';

const roles = {
  butcher: { visitor: /counter|retail|order|sales/i, staff: /prep|cutting|packing|portioning/i, appearance: 'aw:seed-trader' },
  temple: { visitor: /altar(?! (?:ante|foyer))|chancel/i,
    staff: /attendant|vestry|sacristy|prepar|votive|offerings?|registry|records|vestments/i,
    alternateStaff: /linen gallery|scribes room|lamp stores|vessels/i, appearance: 'aw:root-archivist' },
  bookshop: { visitor: /counter|front orders|front catalog/i, staff: /conservation workroom|binding (?:room|shop)/i,
    appearance: 'aw:root-archivist' },
  theater: { visitor: /ticket|box office|warming foyer|forest foyer/i,
    staff: /costume|wardrobe|performer holding|rehearsal|warmup/i, appearance: 'aw:seed-trader' },
  jeweler: { visitor: /service counter|public sales|public jewel|ledger and counter|orders|(?:sales|warming sales) (?:hall|room)/i,
    staff: /lapidary|secure workroom|polishing|setting shop|finework|secured work hall/i, appearance: 'aw:seed-trader' },
  tailor: { visitor: /orders|sales hall|storefront|order lobby/i,
    staff: /sewing|cutting|repair and alteration floor/i, appearance: 'aw:seed-trader' },
  'market-square': { visitor: /stands|stalls|merchant arcade/i,
    staff: /stock(?:ing)? (?:shed|room|arcade)|reserve (?:store|shed)|loading pavilion|produce hall/i,
    appearance: 'aw:seed-trader' },
};
export const authoredServiceWorkdayCategories = Object.freeze(Object.keys(roles));
const directions = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const point = ({ x, y, z }) => [x, y, z];
const horizontalNeighbors = ([x, y, z]) => directions.map(([dx, dz]) => [x + dx, y, z + dz]);
const diagonalNeighbors = ([x, y, z]) => [[x + 1, y, z + 1], [x - 1, y, z + 1], [x + 1, y, z - 1], [x - 1, y, z - 1]];

function originalProduceStall(world, blueprint, plan, orient, grounded) {
  const fixtures = (role, material) => blueprint.voxels.filter(cell => cell.material === material && cell.role === role);
  const counters = fixtures('south service counter', 'pack5:086'), displays = fixtures('produce display', 'pack5:087');
  if (counters.length !== 1 || displays.length !== 1) return [];
  const [counter] = counters, [stock] = displays;
  const hall = blueprint.rooms.find(room => room.uses?.includes('produce-hall'))?.bounds;
  if (!hall) return [];
  const inHall = ([x, , z]) => x >= hall.x0 && x <= hall.x1 && z >= hall.z0 && z <= hall.z1;
  const directions = [[0, 1], [-1, 0], [0, -1], [1, 0]];
  const fixture = cell => {
    const at = point(cell), mounted = world.pack5Layer.cell(orient(at));
    const orientation = cell.orientation ?? 0;
    if (mounted?.symbolicId !== cell.material || mounted.variant !== cell.physicalVariant ||
        mounted.rotation !== (orientation + plan.turns) % 4 || mounted.anchor.join() !== orient(at).join()) return null;
    return { at, orientation, asset: cell.material, variant: cell.physicalVariant };
  };
  const counterFixture = fixture(counter), stockFixture = fixture(stock);
  if (!counterFixture || !stockFixture) return [];
  const [dx, dz] = directions[counterFixture.orientation];
  const observer = [counter.x + dx, counter.y, counter.z + dz], station = [counter.x - dx, counter.y, counter.z - dz];
  if (![point(counter), point(stock), observer, station].every(inHall) || ![observer, station].every(grounded)) return [];
  return horizontalNeighbors(point(stock)).filter(local => inHall(local) && grounded(local)).map(([x, y, z]) => ({
    visitor: { name: 'produce', x: observer[0], y: observer[1], z: observer[2] },
    staff: { name: stock.role, x, y, z }, serving: [station],
    sourceAnchors: { counter: counterFixture.at, stock: stockFixture.at },
    fixtures: [counterFixture, stockFixture], inHall,
  }));
}

function originalShopCounter(world, blueprint, plan, orient, grounded, visitor, staff) {
  const rooms = blueprint.rooms.filter(room => room.uses?.includes('service-counter'));
  const inside = ([x, , z], { bounds: { x0, x1, z0, z1 } }) => x >= x0 && x <= x1 && z >= z0 && z <= z1;
  const room = rooms.find(room => inside(point(visitor), room));
  if (!room) return [];
  return blueprint.voxels.filter(cell => cell.material === 'pack5:086' && inside(point(cell), room)).flatMap(counter => {
    const at = point(counter), mounted = world.pack5Layer?.cell(orient(at));
    const yaw = counter.orientation ?? 0, variant = counter.physicalVariant ?? 'ledger-service';
    if (mounted?.symbolicId !== counter.material || mounted.variant !== variant || mounted.rotation !== (yaw + plan.turns) % 4 ||
        mounted.anchor.join(',') !== orient(at).join(',')) return [];
    const [dx, dz] = [[0, 1], [-1, 0], [0, -1], [1, 0]][yaw];
    const publicCell = [counter.x + dx, counter.y, counter.z + dz], station = [counter.x - dx, counter.y, counter.z - dz];
    if (![publicCell, station].every(cell => inside(cell, room) && grounded(cell))) return [];
    const [x, y, z] = publicCell;
    return [{ visitor: { ...visitor, x, y, z }, staff, serving: [station],
      sourceAnchors: { counter: at }, fixtures: [{ asset: counter.material, at, orientation: yaw, variant }] }];
  });
}

const sunbarter = {
  id: 'r2:market-square:desert:large:03',
  version: '13aaea4fa2acf070720c84cdbad9f95ea3ecc95bbdf93cfc126329a8179875e2',
  stalls: [
    { name: 'Western shaded stalls', use: 'vendor-stalls', counter: 'western stall counter', display: 'dried produce display' },
    { name: 'Eastern shaded stalls', use: 'east-stalls', counter: 'eastern stall counter', display: 'eastern vendor display' },
  ],
};

function sunbarterMarketStalls(blueprint, plan) {
  return blueprint.id === sunbarter.id && plan.sourceVersion === sunbarter.version ? sunbarter.stalls : [];
}

export function originalRegionalMarketStallNames(blueprint, plan) {
  return sunbarterMarketStalls(blueprint, plan).map(group => group.name);
}

function originalRegionalStall(world, blueprint, plan, orient, grounded, group) {
  const room = blueprint.rooms.find(({ name, uses }) => name === group.name && uses.includes(group.use));
  if (!room?.bounds) return [];
  const { x0, x1, z0, z1 } = room.bounds;
  const inHall = ([x, , z]) => x >= x0 && x <= x1 && z >= z0 && z <= z1;
  const exactFixtures = (role, asset, variant) => blueprint.voxels
    .filter(cell => cell.kind === 'fixture' && cell.role === role && cell.material === asset &&
      cell.physicalVariant === variant && inHall(point(cell)))
    .map(cell => {
      const at = point(cell), mountedAt = orient(at), orientation = cell.orientation ?? 0;
      const mounted = world.pack5Layer?.cell(mountedAt);
      return mounted?.symbolicId === asset && mounted.variant === variant &&
        mounted.rotation === (orientation + plan.turns) % 4 && mounted.anchor?.join() === mountedAt.join()
        ? { at, asset, orientation, variant } : null;
    });

  const counters = exactFixtures(group.counter, 'pack5:086', 'ledger-service');
  const displays = exactFixtures(group.display, 'pack5:087', 'stepped-market-tray');
  if (counters.length !== 1 || !counters[0] || !displays.length || displays.includes(null)) return [];
  const [counter] = counters;
  const aisle = ({ at: [x, y, z], orientation }, side) => {
    const [dx, dz] = [[0, 1], [-1, 0], [0, -1], [1, 0]][orientation];
    return [x + side * dx, y, z + side * dz];
  };
  const visitorAt = aisle(counter, 1), station = aisle(counter, -1);
  if (![visitorAt, station].every(at => inHall(at) && grounded(at))) return [];
  const [x, y, z] = visitorAt;
  return displays.flatMap(display => {
    const staffAt = aisle(display, 1);
    if (!inHall(staffAt) || !grounded(staffAt) || [visitorAt, station].some(at => at.join() === staffAt.join())) return [];
    const [staffX, staffY, staffZ] = staffAt;
    return [{ visitor: { name: group.name, x, y, z }, staff: { name: group.display, x: staffX, y: staffY, z: staffZ },
      serving: [station], sourceAnchors: { counter: counter.at, stock: display.at }, fixtures: [counter, display],
      inHall, requiresStockNavigation: true }];
  });
}

function authoredMarketStalls(blueprint, targets, grounded, { world, plan, orient }) {
  let fixtureChoices;
  const mountedFixture = cell => {
    fixtureChoices ??= new Map(readOriginalMarketFixtures(blueprint, fixture =>
      fixture.kind === 'fixture' && /-(trade-counter|stock-display)$/.test(fixture.role))?.map(choice => [choice.at.join(','), choice]));
    const local = point(cell);
    const choice = fixtureChoices.get(local.join(','));
    if (!choice) return undefined;
    const at = orient(local), mounted = world.pack5Layer?.cell(at);
    if (mounted?.symbolicId === choice.asset && mounted.variant === choice.variant &&
        mounted.rotation === (choice.orientation + plan.turns) % 4 && mounted.anchor?.join(',') === at.join(',')) return choice;
    return undefined;
  };
  const sections = blueprint.rooms.filter(room => room.uses?.includes('vendor-stalls')).map(room => room.bounds);
  const within = ([x, , z], { x0, x1, z0, z1 }) => x >= x0 && x <= x1 && z >= z0 && z <= z1;
  for (const bounds of sections) {
    if (bounds !== undefined && (!['x0', 'x1', 'z0', 'z1'].every(key => Number.isSafeInteger(bounds?.[key])) ||
        bounds.x0 > bounds.x1 || bounds.z0 > bounds.z1)) throw Error('Invalid authored vendor stall bounds');
  }
  return targets.flatMap(visitor => {
    const visitorAt = point(visitor);
    if (!grounded(visitorAt)) return [];
    const counters = blueprint.voxels.filter(cell => cell.material === 'pack5:086' && cell.role === visitor.name + '-trade-counter');
    const display = visitor.name + '-stock-display';
    const legacySupplies = blueprint.voxels.filter(cell => cell.role === visitor.name + '-stock' || cell.role === visitor.name + '-supply');
    const supplies = legacySupplies.length ? legacySupplies : blueprint.voxels.filter(cell =>
      cell.role === display && cell.kind === 'fixture' && cell.material === 'pack5:087');
    if (!counters.length || supplies.length !== 1) return [];
    const stock = supplies[0], usesDisplay = stock.role === display;
    const mountedDisplay = usesDisplay ? mountedFixture(stock) : undefined;
    if (usesDisplay && !mountedDisplay) return [];
    let section = sections.find(bounds => bounds && within(visitorAt, bounds));
    if (!section && sections.length === 1 && sections[0] === undefined) {
      // Older stall groups name the counter, stock and visitor but omit room bounds.
      const anchors = [visitor, stock, ...counters];
      const xs = anchors.map(anchor => anchor.x), zs = anchors.map(anchor => anchor.z);
      const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
      if (x1 - x0 <= 4 && z1 - z0 <= 4 && anchors.every(anchor => anchor.y === visitor.y))
        section = { x0: x0 - 1, x1: x1 + 1, z0: z0 - 1, z1: z1 + 1 };
    }
    if (!section || !within(point(stock), section)) return [];
    const staffCells = usesDisplay ? [mountedDisplay.aisle] : horizontalNeighbors(point(stock));
    return horizontalNeighbors(visitorAt).flatMap(station => {
      if (!within(station, section) || !grounded(station)) return [];
      const stationKey = station.join(',');
      const counter = usesDisplay ? counters.find(cell => mountedFixture(cell)?.aisle.join(',') === stationKey) :
        counters.find(cell => horizontalNeighbors(point(cell)).some(at => at.join(',') === stationKey));
      if (!counter) return [];
      return staffCells.filter(at => within(at, section) && grounded(at) &&
        at.join(',') !== stationKey && at.join(',') !== visitorAt.join(',')).map(([x, y, z]) => ({
        visitor, staff: { name: stock.role, x, y, z }, serving: [station],
        sourceAnchors: { counter: point(counter), stock: point(stock) },
      }));
    });
  });
}
const snowHearthRoles = {
  'farm-barn': { visitor: 'sled-loading-hall', staff: 'cold-grain-store', occupation: 'barn-worker' },
  bathhouse: { visitor: 'dry-warming-zone', staff: 'snow-entry-changing', occupation: 'bath-attendant' },
  tavern: { visitor: 'taproom', staff: 'kitchen', occupation: 'publican' },
};
const originalBarnRoles = new Map([
  ['r1:farm-barn:temperate:small:001', { visitor: 'wagon-unload', staff: 'grain-and-hay', activity: 'grain handling' }],
  ['r1:farm-barn:temperate:medium:001', { visitor: 'front-carts-and-loading', staff: 'west-high-grain-store', activity: 'grain handling' }],
  ['r1:farm-barn:mountain:small:001', { visitor: 'stone-unloading-deck', staff: 'west-dry-granary-bin', activity: 'grain handling' }],
  ['r1:farm-barn:enchanted-forest:small:001', { visitor: 'front-empty-cart-and-fiber', staff: 'west-shaded-drying-bay', activity: 'fiber drying' }],
  ['r1:farm-barn:enchanted-forest:medium:001', { visitor: 'wagon-inbound-and-loading', staff: 'west-drying-bay', activity: 'drying and sorting' }],
  ['r1:farm-barn:enchanted-forest:large:001', { visitor: 'wagon-load-transverse', staff: 'east-plant-fiber-hall', activity: 'fiber curing' }],
]);
const originalBathRoles = new Map([
  ['r1:bathhouse:enchanted-forest:small:001', { visitor: 'middle-open-moon-court', staff: 'dry-service-shelter' }],
  ['r1:bathhouse:enchanted-forest:medium:001', { visitor: 'center-open-cloister', staff: 'rear-dry-towel-gallery' }],
  ['r1:bathhouse:enchanted-forest:large:001', { visitor: 'west-therapy-pavilion', staff: 'rear-dressing-vault' }],
]);

function deriveDesertHearthRoles(blueprint) {
  if (blueprint.biome !== 'desert') return undefined;
  const outside = blueprint.portals.find(portal => portal.from === 'outside')?.to;
  const matchRoom = pattern => {
    const rooms = blueprint.rooms.filter(({ id }) => pattern.test(id));
    return rooms.length === 1 ? rooms[0].id : undefined;
  };
  if (blueprint.category === 'farm-barn' && /receiving|cart-bay|warehouse/.test(outside ?? '')) {
    const staff = matchRoom(/threshing-(?:pad|court)$/) ?? matchRoom(/(?:wind-barn|feed-annex)$/);
    if (staff) return { visitor: outside, staff, occupation: 'barn-worker', activity: 'grain handling' };
  }
  if (blueprint.category === 'bathhouse') {
    const visitor = matchRoom(/(?:ablution-court|shaded-ablution|shadow-therapy|shallow-hot-stone|high-bath)$/);
    const staff = matchRoom(/(?:dry-mud-room|linen-and-drying|wardrobe-hall|cloak-house|cloak-archive)$/);
    if (visitor && staff) return { visitor, staff, occupation: 'bath-attendant' };
  }
  return undefined;
}

function deriveSnowHearthRoles(blueprint) {
  if (blueprint.biome !== 'snow') return undefined;
  const arrival = blueprint.portals.find(portal => portal.from === 'outside' && portal.passable)?.to;
  const hasRoom = pattern => blueprint.rooms.find(({ id }) => pattern.test(id))?.id;
  if(blueprint.category==='farm-barn'&&arrival==='triple-sled-unload-gallery'&&blueprint.portals.filter(p=>p.from==='outside'&&p.to===arrival&&p.passable&&p.opening==='triple-separated-sled-doors').length===3){
    const grain=hasRoom(/^west-grain-cold-vault$/);if(grain&&blueprint.portals.some(p=>p.from===arrival&&p.to===grain&&p.passable))return {visitor:arrival,staff:grain,occupation:'barn-worker',activity:'grain handling'};
  }
  if (blueprint.category === 'farm-barn' && /(?:unloading|hay-loading|hay-forecourt|loading-hall)$/.test(arrival ?? '')) {
    const grain = hasRoom(/(?:winter-grain-store|logistics-and-grain|grain-crossing)$/);
    const feed = hasRoom(/(?:frosted-feed-store|feed-and-hay-archive|feed-vault)$/);
    if (grain || feed) return { visitor: arrival, staff: grain ?? feed, occupation: 'barn-worker',
      activity: grain ? 'grain handling' : 'hay and feed handling' };
  }
  if (blueprint.category === 'bathhouse' && /(?:reception|registration)$/.test(arrival ?? '')) {
    const visitor = hasRoom(/(?:insulated-warming|short-glass-bath)$/);
    if (visitor) return { visitor, staff: arrival, occupation: 'bath-attendant' };
  }
  return undefined;
}

function deriveMountainBarnRoles(blueprint) {
  if (blueprint.biome !== 'mountain' || blueprint.category !== 'farm-barn') return undefined;
  const entrances = blueprint.portals.filter(portal => portal.from === 'outside' && portal.passable);
  if (entrances.length === 2 && entrances.every(({ to, opening }) => /^(?:east|west)-cart-depot$/.test(to) && opening === 'walkway') &&
      new Set(entrances.map(({ to }) => to)).size === 2) {
    const grainRoom = blueprint.rooms.find(({ id }) => id === 'grain-drying');
    const cartDepots = new Set(entrances.map(({ to }) => to));
    const passages = blueprint.portals.filter(({ from, to, passable, opening }) =>
      grainRoom && cartDepots.has(from) && to === grainRoom.id && passable && opening === 'walkway');
    if (passages.length === 1) {
      return { visitor: passages[0].from, staff: grainRoom.id, occupation: 'barn-worker', activity: 'grain handling' };
    }
  }
  const feedRooms = blueprint.rooms.filter(({ id }) => /(?:^|-)feed-(?:gallery|store|vault)$/.test(id));
  if (entrances.length !== 1 || feedRooms.length !== 1) return undefined;
  const visitor = entrances[0].to;
  const staff = feedRooms[0].id;
  if (!/(?:^|-)(?:unloading|loading)$/.test(visitor) || staff === visitor) return undefined;
  return { visitor, staff, occupation: 'barn-worker', activity: 'hay and feed handling' };
}

function deriveForestBathRoles(blueprint) {
  if(blueprint.id==='r1:bathhouse:enchanted-forest:large:002'&&blueprint.biome==='enchanted-forest'&&blueprint.category==='bathhouse'){
    const staff='changing',visitor='east-bath';
    const fitted=(room,asset,purpose,at)=>{const r=blueprint.rooms.find(c=>c.id===room);return r&&at.every((n,i)=>n>=r.min[i]&&n<r.max[i])&&blueprint.placements.filter(c=>c.role==='furnishing'&&c.asset===asset&&c.purpose===purpose&&c.at.join()===at.join()).length===1;};
    const passage=(from,to)=>blueprint.portals.filter(p=>p.from===from&&p.to===to&&p.passable).length===1;
    return passage('outside','reception')&&passage('reception',staff)&&passage('reception','gallery')&&passage('gallery',visitor)&&fitted(staff,'pack4:057','changing linen chest',[38,1,4])&&fitted(visitor,'pack4:058','therapy bench',[36,1,24])?{visitor,staff,occupation:'bath-attendant'}:undefined;
  }
  if (blueprint.biome !== 'enchanted-forest' || blueprint.category !== 'bathhouse') return undefined;
  const baths = blueprint.rooms.filter(({ id }) => /(?:^|-)bath$/.test(id));
  const changingRooms = blueprint.rooms.filter(({ id }) => /(?:^|-)cloakroom$/.test(id));
  if (baths.length !== 1 || changingRooms.length !== 1) return undefined;
  return { visitor: baths[0].id, staff: changingRooms[0].id, occupation: 'bath-attendant' };
}

function deriveScreeledgeBathRoles(blueprint) {
  if (blueprint.id !== 'r1:bathhouse:mountain:small:001' || blueprint.architecturalIdentity?.heating !== false)
    return undefined;
  const staff = 'stone-switchback-entry', visitor = 'east-dry-therapy';
  const changingBench = blueprint.placements.some(cell =>
    cell.purpose === 'stone-change-bench' && cell.role === 'furnishing' && cell.workingMechanics === false);
  const passage = blueprint.portals.some(portal => portal.from === staff && portal.to === visitor && portal.passable);
  return changingBench && passage ? { visitor, staff, occupation: 'bath-attendant' } : undefined;
}

export function deriveCragsteamBathRoles(blueprint) {
  // Exact source only: its own west linen room serves its deep dry bathing chamber through the reception hall.
  if (blueprint.id !== 'r1:bathhouse:mountain:small:003' ||
      blueprint.architecturalIdentity?.sourceParts?.length !== 4) return undefined;
  const staff = 'linen', visitor = 'bath', arrival = 'arrival';
  const inside = (at, id) => { const room = blueprint.rooms.find(candidate => candidate.id === id);
    return room && at.every((value, axis) => value >= room.min[axis] && value < room.max[axis]); };
  const furnished = (id, asset) => blueprint.placements.filter(cell =>
    cell.role === 'furnishing' && cell.asset === asset && inside(cell.at, id)).length === 1;
  const passage = (from, to) => blueprint.portals.filter(portal =>
    portal.from === from && portal.to === to && portal.passable).length === 1;
  return passage('outside', arrival) && passage(arrival, staff) && passage(arrival, visitor) &&
    furnished(staff, 'pack4:057') && furnished(visitor, 'pack4:058') ?
    { visitor, staff, occupation: 'bath-attendant' } : undefined;
}

// Source-exact temperate bathing service: the unheated rest gallery is the public room;
// the original north wool-entry cubby is the staffed reception. No new fixtures/heat.
export function deriveWistermereBathRoles(blueprint) {
  if (blueprint.id !== 'r1:bathhouse:temperate:medium:002' || blueprint.biome !== 'temperate' || blueprint.category !== 'bathhouse') return undefined;
  const staff='north-wool-entry',visitor='west-unheated-rest-gallery';
  const inside=(at,id)=>{const r=blueprint.rooms.find(c=>c.id===id);return r&&at.every((v,i)=>v>=r.min[i]&&v<r.max[i]);};
  const fitting=(room,purpose)=>blueprint.placements.filter(c=>c.asset==='pack4:059'&&c.role==='furnishing'&&c.purpose===purpose&&inside(c.at,room)).length===1;
  const passage=(from,to)=>blueprint.portals.filter(p=>p.from===from&&p.to===to&&p.passable).length===1;
  return passage('outside',staff)&&passage(staff,visitor)&&fitting(staff,'empty-wool-cubby')&&fitting(visitor,'unheated-handwashing-rim')?{visitor,staff,occupation:'bath-attendant'}:undefined;
}

// Source-exact temperate bath service: the front ticketing hall, with its own ticket bench and towel counter, is the
// staffed room; the eastern private washing room with its drained rims is the public room. No new fixtures, heat or goods.
export function deriveBriarloopBathRoles(blueprint) {
  if(blueprint.id!=='r1:bathhouse:temperate:large:002'||blueprint.biome!=='temperate'||blueprint.category!=='bathhouse')return undefined;
  const staff='north-arrival-vault',visitor='east-grand-raised-bath';
  const inside=(at,id)=>{const r=blueprint.rooms.find(c=>c.id===id);return r&&at.every((v,i)=>v>=r.min[i]&&v<r.max[i]);};
  const fittings=(room,purpose)=>blueprint.placements.filter(c=>c.role==='furnishing'&&c.purpose===purpose&&inside(c.at,room)).length;
  const passage=(from,to)=>blueprint.portals.filter(p=>p.from===from&&p.to===to&&p.passable).length===1;
  return passage('outside',staff)&&passage(staff,visitor)&&fittings(staff,'reed-waterless-heat-ledger')===1&&fittings(staff,'terrace-bath-map')===1&&
    fittings(visitor,'silent-steam-generator')===1?{visitor,staff,occupation:'bath-attendant'}:undefined;
}
export function deriveCliffstepBathRoles(blueprint) {
  if(blueprint.id!=='r1:bathhouse:mountain:large:001'||blueprint.biome!=='mountain'||blueprint.category!=='bathhouse')return undefined;
  const staff='arrival-locker-hall',visitor='right-wet-washing-room';
  const inside=(at,id)=>{const r=blueprint.rooms.find(c=>c.id===id);return r&&at.every((v,i)=>v>=r.min[i]&&v<r.max[i]);};
  const fittings=(room,purpose)=>blueprint.placements.filter(c=>c.role==='furnishing'&&c.purpose===purpose&&inside(c.at,room)).length;
  const passage=(from,to)=>blueprint.portals.filter(p=>p.from===from&&p.to===to&&p.passable).length===1;
  return passage('outside',staff)&&passage(staff,visitor)&&fittings(staff,'dressing-cubbies')===2&&fittings(staff,'traveler-towel-room')===1&&
    fittings(visitor,'dry-sauna-bench')===1?{visitor,staff,occupation:'bath-attendant'}:undefined;
}
export function deriveFrostspireBathRoles(blueprint) {
  if(blueprint.id!=='r1:bathhouse:snow:large:001'||blueprint.biome!=='snow'||blueprint.category!=='bathhouse')return undefined;
  const staff='insulated-snowlock-entry',visitor='east-private-wash-suite';
  const inside=(at,id)=>{const r=blueprint.rooms.find(c=>c.id===id);return r&&at.every((v,i)=>v>=r.min[i]&&v<r.max[i]);};
  const fittings=(room,purpose)=>blueprint.placements.filter(c=>c.role==='furnishing'&&c.purpose===purpose&&inside(c.at,room)).length;
  const passage=(from,to)=>blueprint.portals.filter(p=>p.from===from&&p.to===to&&p.passable).length===1;
  return passage('outside',staff)&&passage(staff,visitor)&&fittings(staff,'frost-lock-drying-bench')===1&&fittings(staff,'winter-towel-cabinet')===1&&
    fittings(visitor,'right-empty-winter-pool-rim')>0?{visitor,staff,occupation:'bath-attendant'}:undefined;
}
// Source-exact Town baths: each building's own west changing room, with its labelled changing storage, is the staffed room;
// its own west dry bath, with its labelled bench or seat, is the public room. No new fixtures, heat, water or goods.
const westDryBaths = new Map([
  ['r1:bathhouse:snow:large:003', { biome: 'snow', hall: 'promenade', storage: ['west-changing-storage', [12, 1, 24]], seat: ['west-bath-seat', [14, 1, 52]] }],
]);
export function deriveWestDryBathRoles(blueprint) {
  const row = westDryBaths.get(blueprint.id);
  if (!row || blueprint.biome !== row.biome || blueprint.category !== 'bathhouse') return undefined;
  const staff = 'west-changing', visitor = 'west-dry-bath';
  const fitted = (room, asset, [label, at]) => { const r = blueprint.rooms.find(candidate => candidate.id === room);
    return r && at.every((v, i) => v >= r.min[i] && v < r.max[i]) && blueprint.placements.filter(cell =>
      cell.role === 'furnishing' && cell.asset === asset && cell.label === label && cell.at.join() === at.join()).length === 1; };
  const passage = (from, to) => blueprint.portals.filter(portal => portal.from === from && portal.to === to && portal.passable).length === 1;
  return passage('outside', 'arrival') && passage('arrival', staff) && passage('arrival', row.hall) && passage(row.hall, visitor) &&
    fitted(staff, 'pack4:057', row.storage) && fitted(visitor, 'pack4:058', row.seat) ? { visitor, staff, occupation: 'bath-attendant' } : undefined;
}
export function deriveWillowcrownBathRoles(blueprint) {
  if(blueprint.id!=='r1:bathhouse:temperate:large:001'||blueprint.biome!=='temperate'||blueprint.category!=='bathhouse')return undefined;
  const staff='front-ticketing-hall',visitor='eastern-private-washing';
  const inside=(at,id)=>{const r=blueprint.rooms.find(c=>c.id===id);return r&&at.every((v,i)=>v>=r.min[i]&&v<r.max[i]);};
  const fittings=(room,purpose)=>blueprint.placements.filter(c=>c.role==='furnishing'&&c.purpose===purpose&&inside(c.at,room)).length;
  const passage=(from,to)=>blueprint.portals.filter(p=>p.from===from&&p.to===to&&p.passable).length===1;
  return passage('outside',staff)&&passage(staff,visitor)&&fittings(staff,'ticket-bench')===1&&fittings(staff,'towel-counter')===1&&
    fittings(visitor,'east-drained-rim')>0?{visitor,staff,occupation:'bath-attendant'}:undefined;
}

// Exact authored arrival bench and threshing table establish a grain-handling job;
// both must be unique, in the named rooms and connected by an authored passable portal.
export function deriveBriarfordGrainRoles(blueprint) {
  if (blueprint.id !== 'r1:farm-barn:temperate:small:004' || blueprint.category !== 'farm-barn') return undefined;
  const visitor='public-threshing-entry',staff='west-grain-processing';
  const inside=(at,id)=>{const r=blueprint.rooms.find(c=>c.id===id);return r&&at.every((v,i)=>v>=r.min[i]&&v<r.max[i]);};
  const fitting=(room,purpose)=>blueprint.placements.filter(c=>c.asset==='pack4:059'&&c.role==='furnishing'&&c.purpose===purpose&&inside(c.at,room)).length===1;
  const passage=(from,to)=>blueprint.portals.filter(p=>p.from===from&&p.to===to&&p.passable&&p.opening==='two-high-physical-opening').length===1;
  return passage('outside',visitor)&&passage(visitor,staff)&&fitting(visitor,'dry-seed-weights')&&fitting(staff,'sack-loading')?{visitor,staff,occupation:'barn-worker',activity:'grain handling'}:undefined;
}

export function deriveOakfurrowGrainRoles(blueprint) {
  if(blueprint.id!=='r1:farm-barn:temperate:medium:002'||blueprint.category!=='farm-barn')return undefined;
  const visitor='cart-north',staff='grain';
  const passage=(from,to)=>blueprint.portals.filter(p=>p.from===from&&p.to===to&&p.passable&&p.opening==='three-high paired aperture').length===1;
  const room=blueprint.rooms.find(r=>r.id===staff);
  const fitting=(asset,at)=>room&&at.every((v,i)=>v>=room.min[i]&&v<room.max[i])&&blueprint.placements.filter(c=>c.asset===asset&&c.role==='furnishing'&&c.at.every((v,i)=>v===at[i])).length===1;
  return passage('outside',visitor)&&passage(visitor,staff)&&fitting('pack4:057',[9,1,15])&&fitting('pack4:059',[18,1,12])?{visitor,staff,occupation:'barn-worker',activity:'grain handling'}:undefined;
}

export function deriveAuthoredSimpleGrainRoles(blueprint) {
  const lane={
    'r1:farm-barn:desert:small:003':{visitor:'arrival',staff:'threshing',visitorFitting:['pack4:058',[16,1,5]],staffFitting:['pack4:059',[5,1,22]]},
    'r1:farm-barn:enchanted-forest:small:004':{visitor:'tools',staff:'threshing',visitorFitting:['pack4:059',[19,1,13]],staffFitting:['pack4:059',[27,1,19]]}
  }[blueprint.id];
  if(!lane||blueprint.category!=='farm-barn')return undefined;
  const {visitor,staff,visitorFitting,staffFitting}=lane;
  const fitted=(room,[asset,at])=>{const r=blueprint.rooms.find(x=>x.id===room);return r&&at.every((v,i)=>v>=r.min[i]&&v<r.max[i])&&blueprint.placements.filter(c=>c.asset===asset&&c.role==='furnishing'&&c.at.every((v,i)=>v===at[i])).length===1;};
  const passage=(from,to)=>blueprint.portals.filter(p=>p.from===from&&p.to===to&&p.passable&&p.opening==='three-high paired aperture').length===1;
  return passage('outside',visitor)&&passage(visitor,staff)&&fitted(visitor,visitorFitting)&&fitted(staff,staffFitting)?{visitor,staff,occupation:'barn-worker',activity:'grain handling'}:undefined;
}

export function deriveArrivalThreshingBarnRoles(blueprint) {
  if (!['r1:farm-barn:enchanted-forest:small:003','r1:farm-barn:snow:medium:003'].includes(blueprint.id) || blueprint.category!=='farm-barn') return undefined;
  const visitor='arrival',staff='threshing';
  const inside=(at,id)=>{const r=blueprint.rooms.find(c=>c.id===id);return r&&at.every((v,i)=>v>=r.min[i]&&v<r.max[i]);};
  const fitting=(room,asset,purpose)=>blueprint.placements.filter(c=>c.asset===asset&&c.role==='furnishing'&&c.purpose===purpose&&inside(c.at,room)).length===1;
  const passage=(from,to)=>blueprint.portals.filter(p=>p.from===from&&p.to===to&&p.passable).length===1;
  return passage('outside',visitor)&&passage(visitor,staff)&&fitting(visitor,'pack4:059','arrival-bench')&&fitting(staff,'pack4:058','threshing-table')?{visitor,staff,occupation:'barn-worker',activity:'grain handling'}:undefined;
}
export function deriveStonefallBathRoles(blueprint) {
  if (blueprint.id!=='r1:bathhouse:mountain:medium:001'||blueprint.biome!=='mountain'||blueprint.category!=='bathhouse')return undefined;
  const staff='rear-stone-cross-chamber',visitor='west-step-well-gallery';
  const fitting=(room,purpose,at)=>{const r=blueprint.rooms.find(x=>x.id===room);return r&&at.every((n,i)=>n>=r.min[i]&&n<r.max[i])&&blueprint.placements.filter(c=>c.role==='furnishing'&&c.asset==='live:wood'&&c.purpose===purpose&&c.at.join()===at.join()).length===1;};
  const passage=(from,to)=>blueprint.portals.filter(p=>p.from===from&&p.to===to&&p.passable).length===1;
  return passage('outside','front-stone-dry-vestibule')&&passage('front-stone-dry-vestibule',visitor)&&passage(visitor,staff)&&fitting(staff,'stone-cloak-bench',[17,1,32])&&fitting(visitor,'inactive-water-gate',[6,1,21])?{visitor,staff,occupation:'bath-attendant'}:undefined;
}
// The grain worker serves at the original receiving room. The second room is
// the source's own grain storage or threshing area. No machinery is activated.
const townGrainRooms = new Map([
  ['r1:farm-barn:mountain:small:004', {
    rooms: ['public atrium', 'western specialized suite', 'eastern service wing'],
    fittings: [['public atrium', 'wave14-farm-barn-inert-records', 'pack4:059', [52,1,6]],
      ['western specialized suite', 'wave14-farm-barn-inert-inventory', 'pack4:059', [76,1,15]],
      ['eastern service wing', 'wave14-farm-barn-inert-storage', 'pack4:059', [38,1,27]]],
  }],
  ['r1:farm-barn:desert:large:004', {
    rooms: ['entry-exchange', 'west-drying-hall'],
    fittings: [['west-drying-hall', 'stone-threshing-tray', 'pack4:059', [8,1,19]],
      ['east-storage-hall', 'grain-sack-loading', 'pack4:059', [36,1,20]]],
  }],
  ['r1:farm-barn:desert:large:002', {
    rooms: ['intake', 'thresh'],
    fittings: [['intake', 'intake grain', 'pack4:057', [38,1,6]], ['thresh', 'thresh table', 'pack4:059', [38,1,48]]],
  }],
  ['r1:farm-barn:temperate:large:003', {
    rooms: ['intake', 'grain-court'],
    fittings: [['grain-court', 'intake-table', 'pack4:059', [28,1,11]], ['grain-court', 'grain-storage', 'pack4:057', [8,1,23]]],
  }],
  ['r1:farm-barn:mountain:large:002', {
    rooms: ['arrival', 'threshing'],
    fittings: [['arrival', 'arrival-bench', 'pack4:058', [38,1,6]], ['threshing', 'threshing-table', 'pack4:059', [48,1,59]]],
  }],
  ['r1:farm-barn:enchanted-forest:large:003', {
    rooms: ['cart-arrival', 'sorting', 'grain-hall'],
    fittings: [['cart-arrival', 'cart-bench', 'pack4:058', [14,1,9]], ['grain-hall', 'grain-table', 'pack4:059', [36,1,42]]],
  }],
  ['r1:farm-barn:temperate:large:002', {
    rooms: ['north-loading-crosshall', 'middle-raised-windmill-bay', 'west-long-threshing-aisle'],
    fittings: [['north-loading-crosshall', 'hayway-cartographic-map', 'live:wood', [32,1,5]],
      ['west-long-threshing-aisle', 'dry-grain-count', 'live:wood', [5,1,27]]],
  }],
  ['r1:farm-barn:mountain:large:001', {
    rooms: ['front-steep-slope-barn', 'west-long-threshing-room'],
    fittings: [['front-steep-slope-barn', 'empty-feed-register', 'live:wood', [15,1,5]],
      ['west-long-threshing-room', 'static hay-bale-map', 'live:wood', [6,1,22]]],
  }],
  ['r1:farm-barn:snow:large:004', {
    rooms: ['front-ice-grain-exchange', 'west-dry-threshing-loft'],
    fittings: [['front-ice-grain-exchange', 'wave7-farm-barn-inert-ledger', 'pack4:059', [16,1,5]],
      ['west-dry-threshing-loft', 'wave7-farm-barn-support-map', 'pack4:059', [34,1,14]]],
  }],
]);

export function deriveTownGrainRoles(blueprint) {
  const plan = townGrainRooms.get(blueprint.id);
  if (!plan || blueprint.category !== 'farm-barn' || blueprint.biome !== blueprint.id.split(':')[2]) return;
  const { rooms, fittings } = plan;
  if (!rooms.every((to, i) => blueprint.portals.some(p => p.passable === true && p.to === to &&
    p.from === (i ? rooms[i - 1] : 'outside')))) return;
  for (const [room, label, asset, at] of fittings) {
    const bounds = blueprint.rooms.find(r => r.id === room);
    if (!bounds || !at.every((v, i) => v >= bounds.min[i] && v < bounds.max[i])) return;
    if (blueprint.placements.filter(c => c.role === 'furnishing' && c.asset === asset &&
      (c.purpose ?? c.label) === label && c.orientation === 'north' && c.at.join() === at.join()).length !== 1) return;
  }
  return { visitor: rooms[0], staff: rooms.at(-1), occupation: 'barn-worker', activity: 'grain handling' };
}

export function verifyAuthoredHearthWorkday(world, blueprint, plan, overlay, doors) {
  const barn = originalBarnRoles.get(blueprint.id);
  const baths = originalBathRoles.get(blueprint.id);
  const snow = blueprint.biome === 'snow' && snowHearthRoles[blueprint.category];
  const originalSnow = snow && [snow.visitor, snow.staff].every(id => blueprint.rooms.some(room => room.id === id)) ? snow : null;
  const derived = !barn && !baths && !originalSnow &&
    (deriveDesertHearthRoles(blueprint) ?? deriveSnowHearthRoles(blueprint) ??
      deriveMountainBarnRoles(blueprint) ?? deriveForestBathRoles(blueprint) ?? deriveScreeledgeBathRoles(blueprint) ??
      deriveCragsteamBathRoles(blueprint) ?? deriveStonefallBathRoles(blueprint) ?? deriveWistermereBathRoles(blueprint) ?? deriveWillowcrownBathRoles(blueprint) ?? deriveBriarloopBathRoles(blueprint) ?? deriveFrostspireBathRoles(blueprint) ?? deriveCliffstepBathRoles(blueprint) ?? deriveWestDryBathRoles(blueprint) ?? deriveArrivalThreshingBarnRoles(blueprint) ?? deriveBriarfordGrainRoles(blueprint) ?? deriveAuthoredSimpleGrainRoles(blueprint) ?? deriveOakfurrowGrainRoles(blueprint) ?? deriveTownGrainRoles(blueprint));
  const roles = barn ? { ...barn, occupation: 'barn-worker' } : baths ? { ...baths, occupation: 'bath-attendant' } :
    originalSnow ?? derived;
  if (!roles) return undefined;
  const visitorRoom = blueprint.rooms.find(room => room.id === roles.visitor);
  const staffRoom = blueprint.rooms.find(room => room.id === roles.staff);
  if (!visitorRoom || !staffRoom) {
    assert.ok(!barn && !baths, 'Original service rooms are missing');
    return undefined;
  }
  const appearance = 'aw:seed-trader';
  const species = ELDERWOOD_WORKERS.find(worker => worker.id === appearance).species;
  const worker = { ...species, movement: { ...species.movement, stepHeight: 0 } };
  const query = createWorldQuery(createM7MobCollisionReader(world), { resident: () => true, sectionAt: runtimeSectionForY,
    observe: ([x, feet, z]) => ({ hazard: roles.occupation === 'bath-attendant' && waterImmersion(world, { x, feet, z }) > 0 }) });
  const positions = housePositions(overlay, plan);
  const grounded = local => query.grounded(positions.playerAt(local.map((value, axis) => value + (axis === 1 ? 0 : .5))), worker.body);
  function inRoom(room) {
    const distance = local => local.reduce((sum, value, axis) => sum + Math.abs(value - (room.min[axis] + room.max[axis] - 1) / 2), 0);
    return blueprint.walkable.filter(local => local.every((value, axis) => value >= room.min[axis] && value < room.max[axis]) && grounded(local))
      .sort((a, b) => distance(a) - distance(b));
  }
  const publicCells = inRoom(visitorRoom), staffCells = inRoom(staffRoom);
  const visits = new Set(publicCells.map(local => local.join(',')));
  const visit = publicCells.find(local => horizontalNeighbors(local).some(neighbor => visits.has(neighbor.join(','))));
  assert.ok(visit && staffCells.length, 'Original service room has no separate supported public and staff stances');
  const stations = horizontalNeighbors(visit).filter(local => visits.has(local.join(',')));
  const targetKeys = stations.map(local => positions.at(local).join(','));
  const routes = traceOriginalHearthRoutes(world, blueprint, positions, stations.map(positions.at),
    { ...doors, buildHearthsDoorSuccessor: () => overlay }, staffCells[0]);
  for (const key of targetKeys) {
    const route = routes.get(key)?.waypoints;
    if (!route || route.length < 2) continue;
    const outward = walkResidentRoute(query, route, world.seed, worker);
    const returning = walkResidentRoute(query, route.toReversed(), world.seed, worker);
    if (!outward.ok || !returning.ok) continue;
    const [x, y, z] = positions.at(visit);
    return { appearance, occupation: roles.occupation, ...(roles.activity && { activity: roles.activity }),
      ...(derived && { derivedFromOriginalRooms: true }),
      visitor: { room: visitorRoom.id, cell: visit, floor: world.get(x, y - 1, z) },
      staff: { room: staffRoom.id, cell: staffCells[0] }, route: route.map(at => at.map((value, axis) => value - plan.origin[axis])),
      verifiedMovementTicks: [outward.ticks, returning.ticks] };
  }
  throw Error('Original service rooms have no shared player and employee route');
}

export function selectAuthoredInnReception(blueprint) {
  const entrances=blueprint.portals.filter(p=>p.from==='outside'&&p.passable);
  const entry=entrances[0];
  const named=blueprint.architecturalIdentity?.reception;
  if(typeof named!=='string'){
    const arrival=blueprint.rooms.find(r=>r.id===entry?.to);
    if(!arrival||entrances.length!==1)return arrival;
    const fixtureRoom=id=>blueprint.placements.filter(c=>c.room===id&&c.role==='furnishing'&&
      (c.asset==='pack4:059'||c.asset==='pack5:086'));
    if(fixtureRoom(arrival.id).length)return arrival;
    // No named counter: use only an existing unique nearest accessible service-table room.
    // A tie or ambiguous furniture remains unresolved, not invented by the receiver.
    const distances=new Map([[arrival.id,0]]),queue=[arrival.id];for(let i=0;i<queue.length;i++){
      const room=queue[i];for(const portal of blueprint.portals.filter(p=>p.passable&&p.from!=='outside'&&p.to!=='outside')){
        const next=portal.from===room?portal.to:portal.to===room?portal.from:null;
        if(next&&!distances.has(next)){distances.set(next,distances.get(room)+1);queue.push(next);}
      }
    }
    const candidates=blueprint.rooms.filter(r=>distances.has(r.id)&&fixtureRoom(r.id).length);
    if(!candidates.length)return arrival;const closest=Math.min(...candidates.map(r=>distances.get(r.id)));
    const nearest=candidates.filter(r=>distances.get(r.id)===closest);
    return nearest.length===1&&fixtureRoom(nearest[0].id).length===1?nearest[0]:undefined;
  }
  if(named===entry?.to)return blueprint.rooms.find(r=>r.id===entry?.to);
  if(entrances.length!==1)return undefined;
  const passages=blueprint.portals.filter(p=>p.passable&&((p.from===entry.to&&p.to===named)||(p.to===entry.to&&p.from===named)));
  return passages.length===1?blueprint.rooms.find(r=>r.id===named):undefined;
}

export function validInnSconceReceiving(blueprint,index,patch,derivedPatch){
  const original=blueprint.placements?.[index],at=patch?.at,room=blueprint.rooms?.find(r=>r.id===original?.room);
  if(original?.asset!=='pack4:064'||original.role!=='furnishing'||!room||!Array.isArray(at)||at.length!==3||!at.every(Number.isSafeInteger)||
     Object.keys(patch).sort().join()!=='at,orientation'||!at.every((x,i)=>x>=room.min[i]&&x<room.max[i])||
     (Math.abs(at[0]-original.at[0])+Math.abs(at[2]-original.at[2])>2&&JSON.stringify(patch)!==JSON.stringify(derivedPatch))||at[1]<original.at[1]||at[1]-original.at[1]>2)return false;
  const facing={north:[0,-1],east:[1,0],south:[0,1],west:[-1,0]}[patch.orientation];
  if(!facing||blueprint.placements.some((p,i)=>i!==index&&p.at.join()===at.join())||
     (blueprint.walkable??[]).some(p=>p.join()===at.join()||p.join()===[at[0],at[1]-1,at[2]].join())||
     (blueprint.portals??[]).some(p=>p.at.join()===at.join()||p.at.join()===[at[0],at[1]-1,at[2]].join()))return false;
  const support=[at[0]-facing[0],at[1],at[2]-facing[1]];
  return blueprint.placements.some(p=>{
    if(p.at.join()!==support.join())return false;
    if(p.role==='wall')return true;
    // The verified original sconce can be supported by a full authored
    // interior partition. Exact independent native derivation is mandatory;
    // a decorative or partial collision box cannot provide wall backing.
    if(p.role!=='partition'||JSON.stringify(patch)!==JSON.stringify(derivedPatch))return false;
    // Plain wood and stone are the game's own whole blocks, not pack pieces, so the authored cell itself must say it is full.
    if(['live:wood','live:stone','live:deepstone'].includes(p.asset))return p.occupancy?.kind==='full-cell'&&JSON.stringify(p.occupancy.bounds)==='[0,0,0,1,1,1]';
    try{
      // Same first physical variant as pinned M1, only for an unresolved fired-brick partition.
      // An explicit authored variant still wins, and a full collision box is mandatory.
      const implicitBrick = p.asset === 'pack5:080' && p.variant === undefined && p.occupancy?.kind === 'unresolved';
      const variant = implicitBrick ? PACK5_BUILDER_CATALOG.find(r => r.symbolicId === p.asset)?.variants[0] : p.variant;
      const physical=resolveManualFivePackAsset(p.asset,{orientation:p.orientation??'north',variant:variant??null});
      return physical.physical===true&&physical.collisionBoxes.some(b=>b.length===6&&b.every((v,i)=>v===[0,0,0,1,1,1][i]));
    }catch{return false;}
  });
}
// Only a real native-derived variant of the exact unassigned authored
// furnishing may be added. This never changes position, orientation or asset.
export function validInnNativePack5VariantReceiving(blueprint,index,patch,derivedPatch){
  const original=blueprint?.placements?.[index];
  if(blueprint?.category!=='inn'||original?.role!=='furnishing'||!/^pack5:\d{3}$/.test(original.asset)||
     original.occupancy?.kind!=='unresolved'||original.variant!==undefined||!patch||
     Object.keys(patch).join()!=='variant'||typeof patch.variant!=='string'||
     JSON.stringify(patch)!==JSON.stringify(derivedPatch))return false;
  try{return resolveManualFivePackAsset(original.asset,{orientation:original.orientation??'north',variant:patch.variant}).sourcePack===5;}
  catch{return false;}
}
export function verifiedInnNativeEvidence(evidence,blueprint){
  const r=evidence?.reception,rooms=evidence?.rooms,coord=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
  const validBed=x=>coord(x?.bed)&&typeof x.bedVariant==='string'&&Number.isSafeInteger(x.bedRotation)&&
    Array.isArray(x.route)&&x.route.length>=2&&x.route.every(coord);
  const valid=Boolean(evidence?.category==='inn'&&evidence.state==='native-compatible'&&r&&coord(r.fixture?.at)&&coord(r.publicCell)&&
    Array.isArray(r.route)&&r.route.length>=2&&r.route.every(coord)&&Number.isSafeInteger(r.floor)&&
    Array.isArray(r.verifiedMovementTicks)&&r.verifiedMovementTicks.length===2&&r.verifiedMovementTicks.every(n=>Number.isSafeInteger(n)&&n>0)&&
    Array.isArray(rooms)&&rooms.length>0&&new Set(rooms.map(x=>x?.room)).size===rooms.length&&rooms.every(x=>typeof x?.room==='string'&&validBed(x)&&
      (x.extraBeds===undefined||Array.isArray(x.extraBeds)&&x.extraBeds.every(b=>validBed(b)&&b.room===x.room&&b.extraBeds===undefined))));
  if(!valid)return false;
  const verified=rooms.flatMap(room=>[room,...room.extraBeds??[]]);
  if(new Set(verified.map(row=>row.bed.join())).size!==verified.length)return false;
  if(!blueprint)return true;
  const beds=blueprint.placements.filter(p=>p.role==='furnishing'&&p.asset==='pack5:082');
  const origin=evidence.nativeOrigin;
  return Boolean(evidence.canonicalId===blueprint.id&&evidence.turns===0&&coord(origin)&&beds.length===verified.length&&
    beds.every(b=>verified.some(x=>x.room===b.room&&x.bedVariant===b.variant&&x.bed.every((v,i)=>v===b.at[i]+origin[i]))));
}

// The innkeeper receives guests in person. The sole arrival-room lamp is a
// physical witness only. Recompute the stock wall mount from the original
// every time, including during one-site review, before accepting its position.
export function standingInnFixture(blueprint) {
  if (blueprint.category !== 'inn') return;
  const entries = blueprint.portals.filter(p => p.from === 'outside' && p.passable);
  const room = selectAuthoredInnReception(blueprint);
  if (entries.length !== 1 || !room || entries[0].to !== room.id || !/(?:^|-)reception(?:-|$)|^lobby$/.test(room.id)) return;
  const furnishings = blueprint.placements.filter(p => p.room === room.id && p.role === 'furnishing');
  if (furnishings.length !== 1 || furnishings[0].asset !== 'pack4:064') return;
  const [lamp] = furnishings;
  const occupied = new Map(blueprint.placements.map(p => [p.at.join(','), p]));
  const mount = authoredLampMount(lamp, occupied, blueprint, entries[0]);
  if (!mount?.at || !validInnSconceReceiving(blueprint, blueprint.placements.indexOf(lamp), mount, mount)) return;
  return { at: mount.at, asset: lamp.asset, orientation: ['north', 'east', 'south', 'west'].indexOf(mount.orientation),
    numericId: resolveManualFivePackAsset(lamp.asset).numericId };
}

export function verifyAuthoredInnReception(world, blueprint, plan, overlay) {
  const reception = selectAuthoredInnReception(blueprint);
  if (!reception) return undefined;
  const desks = overlay.staticPlacements.filter(cell => cell.room === reception.id && cell.role === 'furnishing' &&
    cell.asset === 'pack5:086' && cell.variant === 'ledger-service');
  // Some compact originals have a single authored table in the arrival room.
  // It can host check-in without adding fixtures or displacing the original geometry.
  const tables = desks.length ? [] : overlay.staticPlacements.filter(cell =>
    cell.room === reception.id && cell.role === 'furnishing' && cell.asset === 'pack4:059');
  const standing = !desks.length && !tables.length && standingInnFixture(blueprint);
  if (!desks.length && tables.length !== 1 && !standing) return undefined;
  assert.ok(desks.length <= 1, 'The original inn has ambiguous reception fixtures');
  const desk = desks[0] ?? tables[0] ?? overlay.staticPlacements.find(p =>
    p.room === reception.id && p.role === 'furnishing' && p.asset === standing.asset && p.at.join() === standing.at.join());
  assert.ok(desk, 'Missing original reception fixture');
  const yaw = ['north', 'east', 'south', 'west'].indexOf(desk.orientation);
  assert.ok(yaw >= 0);
  const { at, playerAt } = housePositions(overlay, plan);
  const facing = (yaw + plan.turns) % 4;
  const fixture = { at: desk.at, asset: desk.asset, orientation: yaw };
  if (desks.length) {
    const mounted = world.pack5Layer.cell(at(desk.at));
    assert.deepEqual([mounted.symbolicId, mounted.variant, mounted.rotation], [desk.asset, desk.variant, facing]);
    fixture.variant = desk.variant;
  } else {
    const mounted = world.manual14Layer.get(at(desk.at));
    fixture.numericId = resolveManualFivePackAsset(desk.asset).numericId;
    assert.deepEqual([mounted.numericId, mounted.orientation], [fixture.numericId, facing]);
  }
  const worker = ELDERWOOD_WORKERS.find(member => member.id === 'aw:seed-trader').species;
  const movement = { ...worker, movement: { ...worker.movement, stepHeight: 0 } };
  const query = createWorldQuery(createM7MobCollisionReader(world), { resident: () => true, sectionAt: runtimeSectionForY,
    observe: () => ({ hazard: false }) });
  const toWorld = ([x, y, z]) => playerAt([x + .5, y, z + .5]);
  const walk = new Set(blueprint.walkable.filter(local => local.every((value, axis) =>
    value >= reception.min[axis] && value < reception.max[axis])).map(cell => cell.join(',')));
  if (standing) assert.deepEqual(fixture, standing);
  const [x, height, z] = desk.at, y = standing ? reception.min[1] : height;
  const [dx, dz] = [[0, -1], [1, 0], [0, 1], [-1, 0]][yaw];
  const side = sign => [1, 2].map(distance => [x + sign * distance * dx, y, z + sign * distance * dz])
    .find(local => walk.has(local.join(',')) && query.grounded(toWorld(local), worker.body));
  const aisle = distance => [x + distance * dx, y, z + distance * dz];
  const visitor = standing ? aisle(2) : side(1), counter = standing ? aisle(1) : side(-1);
  if (standing) assert.ok([visitor, counter].every(cell => walk.has(cell.join()) && query.grounded(toWorld(cell), worker.body)),
    'Standing reception requires two clear grounded arrival cells');
  assert.ok(visitor && counter, 'The original reception lacks separate public and innkeeper stances');
  if(!blueprint.architecturalIdentity?.reception&&reception.id!==blueprint.portals.find(p=>p.from==='outside'&&p.passable)?.to){
    const target=at(visitor),routes=traceOriginalHearthRoutes(world,blueprint,{at,playerAt},[target],{buildHearthsDoorSuccessor:()=>overlay});
    const accessible=routes.get(target.join(','));assert(accessible?.forward.ok&&accessible?.reverse.ok&&accessible.waypoints?.length,'Original alternate reception has no genuine public route');
  }
  const floorAt = cell => {
    const [x, y, z] = at(cell);
    return world.get(x, y - 1, z);
  };
  const floor = floorAt(visitor);
  for (const home of horizontalNeighbors(counter)) {
    if (standing && home.join() === visitor.join()) continue;
    if (!walk.has(home.join(',')) || floorAt(home) !== floor || floorAt(counter) !== floor) continue;
    const route = [toWorld(home), toWorld(counter)];
    const forward = walkResidentRoute(query, route, world.seed, movement);
    const reverse = walkResidentRoute(query, route.toReversed(), world.seed, movement);
    if (forward.ok && reverse.ok) return { fixture,
      publicCell: visitor, route: [home, counter], floor, verifiedMovementTicks: [forward.ticks, reverse.ticks] };
  }
  throw Error('The original reception lacks a bidirectional innkeeper route');
}

export function verifyAuthoredServiceWorkday(world, blueprint, plan, { marketStalls = false, produceCounter = false, shopCounter = false } = {}) {
  const policy = roles[blueprint.category];
  assert.ok(policy, 'No established workday contract for original role');
  assert.ok(!(marketStalls || produceCounter) || blueprint.category === 'market-square', 'Vendor-level checks require an original market');
  assert.ok(!marketStalls || !produceCounter);
  const targets = readOriginalTradeRouteTargets(blueprint);
  const visitor = targets.filter(target => policy.visitor.test(target.name)).at(-1);
  const findStaff = pattern => targets.find(target => target !== visitor && pattern?.test(target.name));
  const staff = findStaff(policy.staff) ?? findStaff(policy.alternateStaff);
  const species = ELDERWOOD_WORKERS.find(worker => worker.id === policy.appearance).species;
  const movement = { ...species, movement: { ...species.movement, stepHeight: 0 } };
  const query = createWorldQuery(createM7MobCollisionReader(world), { resident: () => true, sectionAt: runtimeSectionForY,
    observe: () => ({ hazard: false }) });
  const orient = tradePlacementTransform(blueprint, plan);
  const center = ([x, y, z]) => orient([x + .5, y, z + .5], 0);
  const floor = new Set(blueprint.voxels.filter(cell => cell.kind === 'floor').map(({ x, y, z }) => `${x},${y + 1},${z}`));
  const supported = new Map();
  const grounded = local => {
    const key = local.join(',');
    if (!supported.has(key)) supported.set(key, floor.has(key) && query.grounded(center(local), movement.body));
    return supported.get(key);
  };
  const workstations = produceCounter ? originalProduceStall(world, blueprint, plan, orient, grounded) :
    shopCounter && visitor && staff ? originalShopCounter(world, blueprint, plan, orient, grounded, visitor, staff) :
    !marketStalls && visitor && staff ? [{ visitor, staff, serving: horizontalNeighbors(point(visitor)).filter(grounded) }] :
    blueprint.category === 'market-square' ? [
      ...authoredMarketStalls(blueprint, targets, grounded, { world, plan, orient }),
      ...sunbarterMarketStalls(blueprint, plan).flatMap(group => originalRegionalStall(world, blueprint, plan, orient, grounded, group)),
    ] : [];
  assert.ok(marketStalls || workstations.length, 'Original rooms and fixtures do not identify both public and staff areas');
  const certified = (a, b) => {
    const result = findRoute(query, movement, a, b, { quota: 6, radius: 2 });
    return result.status === 'complete' && result.nodes.length === 1;
  };
  const knownLegs = { steering: new Map(), navigation: new Map(), stock: new Map() };
  const verifiedStalls = new Map();
  workstation:
  for (const workday of workstations) {
    if (verifiedStalls.has(workday.visitor.name)) continue;
    const visitorAt = point(workday.visitor), staffAt = point(workday.staff);
    assert.ok(grounded(visitorAt) && grounded(staffAt), 'Original public or staff stance lacks grounding');
    assert.ok(workday.serving.length > 0, 'Original service area lacks a separate grounded staff stance');
    const stations = new Set(workday.serving.map(local => local.join(',')));
    const useSteering = workday.sourceAnchors && !produceCounter;
    const walk = useSteering ? (a, b) => {
      if (workday.requiresStockNavigation) {
        const result = findRoute(query, movement, a, b, { quota: 8, radius: 5 });
        if (result.status !== 'complete' || result.nodes.length !== 1) return false;
      }
      return walkResidentRoute(query, [a, b], world.seed, movement).ok;
    } : certified;
    const known = workday.requiresStockNavigation ? knownLegs.stock : useSteering ? knownLegs.steering : knownLegs.navigation;
    const queue = [{ local: staffAt, previous: null }], reached = new Set([staffAt.join(',')]);
    for (let index = 0; index < queue.length; index++) {
      const current = queue[index];
      if (current.previous && stations.has(current.local.join(','))) {
        const localRoute = [];
        for (let leg = current; leg; leg = leg.previous) localRoute.unshift(leg.local);
        const route = localRoute.map(center);
        const forward = walkResidentRoute(query, route, world.seed, movement);
        const reverse = walkResidentRoute(query, route.toReversed(), world.seed, movement);
        if (forward.ok && reverse.ok) {
          const mounted = orient(visitorAt);
          const witness = { appearance: policy.appearance, visitor: { name: workday.visitor.name, cell: visitorAt,
            floor: world.get(mounted[0], mounted[1] - 1, mounted[2]) }, staff: { name: workday.staff.name, cell: staffAt },
            station: current.local, route: route.map(at => at.map((value, axis) => value - plan.origin[axis])),
            verifiedMovementTicks: [forward.ticks, reverse.ticks],
            ...(workday.sourceAnchors && { sourceAnchors: workday.sourceAnchors }),
            ...(workday.fixtures && { localRoute, fixtures: workday.fixtures }) };
          if (!marketStalls) return witness;
          verifiedStalls.set(workday.visitor.name, witness);
          continue workstation;
        }
      }
      const from = center(current.local);
      const neighbors = horizontalNeighbors(current.local);
      // Some original stalls use an open corner between their display and stock.
      // The resident engine must physically traverse each diagonal in both directions.
      if (useSteering && !shopCounter) neighbors.push(...diagonalNeighbors(current.local));
      for (const local of neighbors) {
        const key = local.join(',');
        if (reached.has(key) || key === visitorAt.join(',') || workday.inHall && !workday.inHall(local) || !grounded(local)) continue;
        const to = center(local);
        // Each alternative reuses the same read-only mounted floor and resident body.
        const leg = [current.local.join(','), key].sort().join('/');
        if (!known.has(leg)) known.set(leg, walk(from, to) && walk(to, from));
        if (!known.get(leg)) continue;
        reached.add(key);
        queue.push({ local, previous: current });
      }
    }
  }
  if (marketStalls) {
    const names = new Set(blueprint.voxels.flatMap(({ role, material }) =>
      material === 'pack5:086' && role?.endsWith('-trade-counter') ? [role.slice(0, -'-trade-counter'.length)] : []));
    for (const { name } of sunbarterMarketStalls(blueprint, plan)) names.add(name);
    const groundedStalls = new Set(workstations.map(({ visitor }) => visitor.name));
    return [...names].map(name => verifiedStalls.get(name) ?? { name,
      refusal: groundedStalls.has(name) ? 'unreachable-station' : 'unverified-source-anchors' });
  }
  throw Error('Original staff area lacks a bidirectional engine route to the service stance');
}

/** A legacy stowed leaf is replaced by its authenticated stock jamb.
 * The fixture override addresses that same frozen slot after restoration;
 * it is never an override of the actual hinged leaf or its opening. */
export function validInnRestoredJambReceiving(blueprint,index,patch,successor){
 const old=blueprint?.placements?.[index],jamb=successor?.staticPlacements?.[index],same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 return Boolean(blueprint?.category==='inn'&&old?.role==='door'&&old.asset==='pack2:020'&&
   same(patch,{variant:'hearth-running-bond'})&&jamb?.asset==='pack5:080'&&['wall','partition'].includes(jamb.role)&&
   jamb.occupancy?.kind==='unresolved'&&jamb.variant===undefined&&same(jamb.at,old.at)&&
   successor.restoredJambs?.some(row=>same(row,jamb))&&successor.doors?.some(door=>door.asset==='pack2:020'&&same(door.sourceStowedAt,old.at))&&
   blueprint.placements.some(cell=>['wall','partition'].includes(cell.role)&&cell.asset===jamb.asset&&cell.orientation===jamb.orientation&&
     same(cell.occupancy,jamb.occupancy)&&cell.variant===undefined));
}
