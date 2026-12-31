import { mountainV8DatabaseFactory } from '../manual-biomes/mountain-v8-isolated-storage.mjs';
import { createMobSourceRevision } from '../mobs/source-edit-epoch.mjs';
import { observeGroundedService } from './grounded-service-visit.mjs';
import { openWorkplaceCitizen } from './workplace-citizen.mjs';
import { settlementClassForSite, settlementLandmarkId } from './settlement-identity.mjs';
import { settlementRegionContains } from './site-discovery.mjs';
import { readCommittedVillagePlots } from './ordinary-reviewed-general-store.mjs';
import { bankClerkSources, inspectBankClerk } from './original-bank.mjs';
import { BLOCK, chunkCoord } from '../voxel.mjs';
import { sectionChunkRadius } from '../depth.mjs';
import { traverseRetainedDescent } from '../living-underworld/retained-switchback-descent-route.mjs';
import { civicVillageStreet } from './original-civic-hall.mjs';
import { guildLedgerSpace, originalInstitutionPlacement } from './original-institution.mjs';
import { inspectOriginalGroundedInstitutionCourse } from './original-library-course.mjs';
import { resolveHearthCell } from './hearth-materializer.mjs';

// Frozen Builder payload and turn-zero placement contract. An exact match only
// enables a receiver. Production eligibility stays with the catalog owner.
const guildSources = [
  ["r4:guildhall:temperate:small:01","0115b44f39bb724c7f5843ab8ba26da1af3c5b4b5e29097490089b743bf39849","6cab850b2c4b497e1e4f11d29a62996fd811d608dcf702be09bbcb2854c58e1d"],
  ['r4:guildhall:mountain:small:01', '1601703cdffc514da44572bfd8bcc325c6009642eaad47aeb6825010a6878e41', '705bd602a2430855eecff4b02d5b470f9969b60187fb815007b8e3ee5223fd0f'],
  ['r4:guildhall:enchanted-forest:medium:01', '172626777dd8e686bdfc47667e7b9a8866ad5c2385c22bc9c1e9a541350a9e36', '969b3fb576d4a733e57c49b0d72def610df18fe002379228853c02513ae5817b'],
  ['r4:guildhall:desert:large:01', '9093383b0cd5ec60738f3fe677050330934a653f99ed99e5aa212bb38eb64026', 'a7668c04c053450da926793a162ef06ba1e241970f90cb7af1f5fc77cd61a934'],
  ['r4:guildhall:desert:large:02', 'ec1f1b59b12c170d34225805f6c5eff650939074046398979ccd3a0867dae64a', '1eb0c57051919f0de088d175adf995b3940fbb13b37c8ea55e4382e52fd627d1'],
  ['r4:guildhall:enchanted-forest:large:01', '1faf87b47c1acf5479672e224255b797e342d95060ffd085455692ae94f94d90', '762034f57f826590aa990343011700e4022aef560ef97b99d357db9f477ff913'],
  ['r4:guildhall:enchanted-forest:large:02', '9dac15cfc516a4daa199e914d09eb31a571d8175d6760c75ee2548aafa96c1e9', '4319a1934c16489b4390335294d06f03e96cd4346ff83b443f1ab31ff33c0346'],
  ['r4:guildhall:mountain:large:01', '3be491bdc6a22869da9ecc760ebdc8b42d81f017723c2867a7f22fd9df73095f', '5acd69f7da6ba722a364a5ae2add34b2746db9d05bb5ac6f6dcb0c4cfca7adde'],
  ['r4:guildhall:mountain:large:02', '2b0e926fd99b11d53416e2406da2a1bc52b32103f23cff1f904e2c69a4c22027', '2e8619d57fe45ea5f20e4248b59c84f8e8626598af070fb8ad318c20d73f7e87'],
  ['r4:guildhall:snow:large:01', 'fc80fe5e2b2485ac0fb5fd6b286e25a19b9817cc838369834897b950f98d0b0c', '7e1dad600d2b38666a365339fb890fb4578a1aeab1b7cc24c4fb37ccf288884e'],
  ['r4:guildhall:snow:large:02', '3ddc8b06c01d0b0596f1299ac49d24960bfc75a53befbdc4ac465fa3b8ca64c9', 'e5b554fa6bfcb57faa502ab0408b8b49fd0bc7020575bede910767faa415b366'],
  ['r4:guildhall:temperate:large:01', 'eaeaba74352b196a2cedaae04dfada3325dccd0fcd27880f5c2a92ec9f4ed5e8', '1753265605e02557663fd1bc9397eb2973a36703104768bda0f793dd0d2a7a3f'],
  ['r4:guildhall:temperate:large:02', '1b745f5fba8996c32c2e9cc558f64d911dd394bec7d00ae6bdf521c8989aaeac', 'b197dd5bf0d1afd7617cf244330b5dea800cfa6dc27327d6c97706640484eb2f'],
  ['r4:guildhall:desert:medium:01', '29755b9ed4027418e4d3dd2d3951368a275f8c98e00dbc80ec6931d863077905', '5cfc7016a28846ece02fa6fc526bc9c9b0fe3c3d579e3ae49639997523dff050'],
  ['r4:guildhall:desert:medium:02', '0009eab9b94ba7fe9a05b981bd9c401786278d861fb1e16ff77372b4730469b7', '75d3c8ffbc2b77b503d8188daadad6ee1579dc075346540711ec8079dc7b06e0'],
  ['r4:guildhall:desert:small:01', '4f03cf25f2ccd802ed132ef716c86c4af857e5bcc552102792bba92ba5fe735a', 'fe3e9c9f75c6d43de4d0a4133aff02cb149a48617af4328fcba4c743ee908a02'],
  ['r4:guildhall:desert:small:02', '5b8db3493f9853d6a7584c0f622909e9fc39a25bc8b753286779c8ea3f06704c', '572c56a0d013b02ef85c10db054d3599167fde695ea1d4019b34407658a7b4dc'],
  ['r4:guildhall:enchanted-forest:medium:03', '63749348a4565ca832fc35bb4fb53cb6f9cf27e142d82fd31a280d9b6cf8f520', 'f9078727f712a0bdfd776f440e5ad397d776311e4b3ad5a41ad57ac1a2599f91'],
  ['r4:guildhall:enchanted-forest:small:01', '9a6d51904003427bc7d253c0ee84d43c416f83f5e9c21e0175c5bdbfb06c0da8', 'f54c7db911b3a1fc152bf15d3efe454c44db19cd527fd9b8bcb83bed87cf6ac8'],
  ['r4:guildhall:enchanted-forest:small:02', 'b46ba9c92602fa7deda261d41625e67ada767b02077b535fc8595a85393fd304', '85a76c255f62247dfe9177fdf0b119039e183657424e762659f9ab07efcaa980'],
  ['r4:guildhall:mountain:medium:01', '2fbba3fcc92a903603250cc4c8fb0d74c9c94b42afa2ac12e5ba6778d3eb0ab7', '4e8082f1c8dcafef4f54ba17327b6d2f3951b638734933ef3b2b9db911f0ba18'],
  ['r4:guildhall:mountain:medium:02', 'f26f962c79449bdc9f7fbc7b29a147af0bbf1579d40decfc8733cdf12594c939', 'c62098980be367d37374cca627085e00c27767512cbf35cb4665c29567c88095'],
  ['r4:guildhall:mountain:small:02', '22535a00032bbccdfab2849c34f46293c942cdcdfb15f5478ea6686623895393', '4dc2bc6f92f295b8edb0ec2988d1209f716221227afbc7e1b67a291140045aba'],
  ['r4:guildhall:snow:medium:01', '1123549fccb5872c2cd59a51f9609e2e8292633ccac0e914920f0db420740ca8', '6db62a2a4e8cabbe7179a33a0a28e264bf78810e0976a726045b5f1a1e8f9a5b'],
  ['r4:guildhall:snow:medium:02', 'a9b65536063aba015e075f4596e677e1c1b96f22100e7e5b86700fd455abb637', '274102f0c9b409cf4196d259cafd3865093b54ee2e8879b60577efeb9dda1db1'],
  ['r4:guildhall:snow:small:01', 'b5654a8835c1175acc13dc6006a1ce21ffd03127bcd2efb89cf018f847fe2947', '677fb11458dc0a877ec30a2aef9695c029df464bc3eb3077559505d68ded90d7'],
  ['r4:guildhall:snow:small:02', 'c373ba3897b984c740b556e5c2590a66b9c281ff5d8d48003be3b785e2f20ccc', '9f62df3d25ce503fb70cf1c152035c094663332f6c0267782ed2bb763adfe22e'],
  ['r4:guildhall:temperate:medium:01', '0b24c2bd1cebccd84c1a32e046956c1b045b7e980c70346e8d9c638aa4b5ec52', '1c1091fb4988007dcc30c7e21cccb56ed60a5b99c59221b7b52cf3f6b603b55c'],
  ['r4:guildhall:temperate:medium:02', '46a46b5c9fc596832cc65715d4ef81519931b7d75d3707bbb1c80f3e6db57feb', '65e65448837f7a815b206d83b8e65220a4b0eb290b701aca4a3b5da361dc2669'],
  ['r4:guildhall:temperate:small:02', 'c67cd028069ab78dec0cf4d4932ddd6254e8cd9335d978d9879e1f5080bf02de', 'be86e2d6ea8de60eab429e8115a411ee2617f800a7784528421f13ead15b6046'],
].map(([canonicalId, sourceVersion, placementSha256]) => {
  const [, category, biome, size] = canonicalId.split(':');
  return Object.freeze({ canonicalId, sourceVersion, placementSha256, category, biome, size, settlement: size === 'large' ? 'town' : 'village' });
});
// The exact consular office and its authored records room share the civic
// register visit. No currency, stock or diplomatic state is attached.
const embassySources = [
  ['r4:embassy:enchanted-forest:small:01', 'dc537881b90c757c14871eec0cf2591788c29d36d11979019a09734951077320', '688e581bd5896b8232d6ae2184fae4fde14dba3bade4252f8638a43e6f65ccf0', 'registry'],
  ['r4:embassy:desert:medium:01', 'd2c9b82583bff026ae9e23c73f8d849124cb7030a59f3b900c302ffe0fa29386', 'b323c5ed4e2a622d4b9095e5cb31180229a3cca9ddc130e7a2cee5685cbd3c4a', 'treaty-archive'],
  ['r4:embassy:snow:medium:03', '09411be84728eb38908fc32b178dbee67f2545d02ed03d4f307340dcbe9c8ec8', 'ba7a450b322ca50b7be8bfad304f784e1e74862d66a880e88dd2dc05f8609c73', 'treaty-archive'],
  ['r4:embassy:temperate:medium:02', '2dd96b6bd9519429e7f07b69a5d51c0e4b6588b26214f23cf766caa420708b75', '52e98257e54d2de28fb7303d5c018606be69b9d8dd48eee6064d40b2f9fc2526', 'treaty-archive'],
  ['r4:embassy:desert:small:01', '64bb3ddb5b6410c150965a264d0a2750194c6726fa91db436ee0c4f55aecf941', '072c1bfead63584e4ff349899ab3a4c8fa17d30509a4a9b2be3d441832180f73', 'treaty-archive'],
  ['r4:embassy:temperate:small:02', 'd3db2d14eb58bb4af3d12994ba4accbb3c95cd07275e520b863fd8c2b098e5ed', '48a6c4c392fc5ed6422ffb94568a5c3b795597a788e05ba2f47cfdba5abe4bea', 'treaty-archive'],
  ['r4:embassy:mountain:medium:01', '137fd37fc5f05a538f144571e63fbb39aaf11af643fe0c6fe9d1e26ee320eda6', 'a173712c38f5a00e0e648a172cfff2647f6aeb6e847afff58a82739c2e8514d7', 'treaty-archive'],
  ['r4:embassy:mountain:small:01', '0b1d63a3422bafff2bb64ba54a2e09e5a96562fdb82db8b03edbc5e40f70b4bb', '208386f179986856538d8ed1162a8e1d8307151e3ee5c61799b8e3d772fd9e4f', 'treaty-archive'],
].map(([canonicalId, sourceVersion, placementSha256, recordsRoom]) => {
  const [, category, biome, size] = canonicalId.split(':');
  return Object.freeze({ canonicalId, sourceVersion, placementSha256, category, biome, size, recordsRoom,
    settlement: size === 'large' ? 'town' : 'village' });
});
export const ledgerSources = Object.freeze([...guildSources, ...embassySources, ...bankClerkSources.map(source =>
  Object.freeze({ ...source, category: 'bank', settlement: source.size === 'large' ? 'town' : 'village' }))]);

export const ledgerSource = plot => ledgerSources.find(row =>
  row.canonicalId === plot?.canonicalId && row.sourceVersion === plot.sourceVersion && plot.turns === 0);

export function inspectLedgerClerk(world, blueprint, plot, scope, roads) {
  const source = ledgerSource(plot);
  if (!source || !scope?.site || settlementClassForSite(scope.site) !== source.settlement) return null;
  if (source.category === 'bank') return inspectBankClerk(world, blueprint, plot, scope, roads);
  const embassy = source.category === 'embassy';
  if (source.canonicalId !== blueprint?.id || source.biome !== blueprint.biome ||
      blueprint.type !== source.category || !civicVillageStreet(world, scope, plot, blueprint, roads)) return null;
  const ledger = embassy ? blueprint.spaces?.find(s => s.kind === source.recordsRoom) : guildLedgerSpace(blueprint);
  if (!ledger) return null;
  const belfry = ledger.kind === 'north-ledger-belfry';
  const endpoints = belfry ? { ...blueprint, spaces: [...blueprint.spaces, ledger] } : blueprint;
  const course = inspectOriginalGroundedInstitutionCourse(world, endpoints, plot, embassy ? 'consular-office' : 'gathering-hall', ledger.kind);
  if (!course) return null;
  const { materials, overlay } = originalInstitutionPlacement(blueprint, plot.sourceVersion);
  const byRef = new Map(materials.map(row => [row.ref, row]));
  const fixtures = [];
  for (const cell of overlay.staticPlacements) {
    const material = byRef.get(cell.asset);
    if (!material) continue;
    const at = cell.at.map((n, i) => n + plot.origin[i]);
    const { numericId, pack } = material;
    const orientation = resolveHearthCell(cell).orientation;
    if (pack === 2) {
      const state = world.getPack2State?.(...at);
      if (state?.id !== numericId || state.rotation !== orientation || world.get(...at) !== numericId) return null;
    } else {
      const actual = world.manual14Layer?.get(at);
      if (actual?.numericId !== numericId || actual.orientation !== orientation) return null;
    }
    fixtures.push({ at, numericId, orientation, pack2: pack === 2 });
  }
  const { route } = course;
  const records = route[0].map(Math.floor), council = route.at(-1).map(Math.floor);
  const lane = route.map(([x, feet, z]) => ({ x: x - .5, feet, z: z - .5 }));
  const floor = belfry || embassy ? BLOCK.STONE : BLOCK.WOOD;
  if (!fixtures.some(f => f.pack2) || ![records, council].every(([x, y, z]) => world.get(x, y - 1, z) === floor) ||
      !traverseRetainedDescent(world, lane).ok || !traverseRetainedDescent(world, lane.toReversed()).ok) return null;
  return { route, records, council, fixtures, ...((belfry || embassy) && { floor }) };
}

const guildService = Object.freeze({
  name: 'Sign the guild ledger', title: 'Guild ledger', arrival: 'guild-assembly', destination: 'guild-ledger',
  arrivalLabel: 'Guild Assembly', destinationLabel: 'Guild Ledger',
  instruction: 'Visit the ledger with the clerk, then return to the assembly to register your visit.',
  recordedMessage: 'Guild visit registered in the Adventure Journal',
  intents: Object.freeze({
    travel: Object.freeze(['walk-to-ledger', 'return-to-assembly']),
    rest: Object.freeze(['staff-ledger', 'attend-assembly']),
  }),
});
const bankService = Object.freeze({
  name: 'Check the bank ledger', title: 'Bank ledger', arrival: 'bank-counter', destination: 'bank-ledger',
  arrivalLabel: 'Bank Counter', destinationLabel: 'Bank Ledger',
  instruction: 'Check the records with the clerk in the office, then return to the counter.',
  recordedMessage: 'Ledger visit registered in the Adventure Journal',
  intents: Object.freeze({
    travel: Object.freeze(['walk-to-ledger', 'return-to-counter']),
    rest: Object.freeze(['staff-ledger', 'staff-counter']),
  }),
});
const embassyService = Object.freeze({
  name: 'Register an embassy visit', title: 'Embassy records', arrival: 'consular-office', destination: 'embassy-records',
  arrivalLabel: 'Consular Office', destinationLabel: 'Embassy Records',
  instruction: 'Visit the records room with the clerk, then return to the consular office to register your visit.',
  recordedMessage: 'Embassy visit registered in the Adventure Journal',
  intents: Object.freeze({
    travel: Object.freeze(['walk-to-records', 'return-to-office']),
    rest: Object.freeze(['staff-records', 'staff-office']),
  }),
});
export const ledgerService = category => category === 'guildhall' ? guildService :
  category === 'bank' ? bankService : category === 'embassy' ? embassyService : null;

async function digest(value) {
  const bytes = new TextEncoder().encode(JSON.stringify(value));
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), n => n.toString(16).padStart(2, '0')).join('');
}

export async function readLedgerPlacements(world, receipts, catalog, isCurrent) {
  const classification = receipts?.scope?.site && settlementClassForSite(receipts.scope.site);
  if (!['village', 'town'].includes(classification)) return [];
  const plots = readCommittedVillagePlots(world, receipts, isCurrent, classification);
  if (!plots) return [];
  const [seed, rx, rz] = receipts.scope.site.split(':').slice(2).map(Number);
  if (seed !== world.seed) return [];
  const placements = [];
  for (const plot of plots) {
    const source = ledgerSource(plot);
    if (!source || source.settlement !== classification || !plots.every(p => p.canonicalId.split(':')[2] === source.biome) ||
        !settlementRegionContains(rx, rz, plot.origin[0], plot.origin[2])) continue;
    const entry = catalog?.get(plot.canonicalId);
    if (entry?.canonicalId !== source.canonicalId || entry.sourceVersion !== source.sourceVersion ||
        entry.category !== source.category || entry.biome !== source.biome || entry.size !== source.size ||
        !entry.settlements?.includes(source.settlement) || await digest(entry.placement) !== source.placementSha256 || !isCurrent()) continue;
    const blueprint = await catalog.loadBlueprint(plot.canonicalId, { settlement: source.settlement, version: plot.sourceVersion });
    if (blueprint && await digest(blueprint) === source.sourceVersion && isCurrent()) placements.push({ plot, source, blueprint });
  }
  return placements;
}

// The same citizen and three stock register receipts used by the municipal clerk.
// The two landmarks, workday and journal are private to this workplace at this site.
// At a large counting house a customer waiting at one desk can leave the
// opposite part of the clerk's route outside the resident surface window.
// Reuse the stock distant workday. Service still needs a live grounded actor.
export function needsDistantBankWorkday(source, { route, records, council }) {
  if (source.category !== 'bank' || source.size !== 'large') return false;
  const radius = sectionChunkRadius(0, 0);
  return [records, council].some(visitor => route.some(position =>
    [0, 2].some(axis => Math.abs(chunkCoord(position[axis]) - chunkCoord(visitor[axis])) > radius)));
}

async function openLedgerClerk(ports, receipts, roads, { plot, source, blueprint }) {
  const { scope, placement, placementSha256 } = receipts;
  const { getWorld, readCitizen, readSchoolPlayer = ports.readPlayer, isCurrent } = ports;
  const world = getWorld(), revision = createMobSourceRevision(world);
  const inspect = () => inspectLedgerClerk(world, blueprint, plot, scope, roads);
  const course = inspect();
  if (!course || !isCurrent()) return null;
  const serialized = JSON.stringify(course);
  let checked = revision(), intact = true;
  function participates() {
    if (!isCurrent()) return false;
    const before = revision();
    if (before !== checked) {
      intact = JSON.stringify(inspect()) === serialized;
      checked = before;
    }
    return intact && revision() === checked;
  }
  const { category, biome } = source, service = ledgerService(category);
  const landmark = (token, label, point) => ({ id: settlementLandmarkId(scope.site, token), label, point });
  const arrival = landmark(service.arrival, service.arrivalLabel, course.records);
  const destination = landmark(service.destination, service.destinationLabel, course.council);
  const id = scope.site + ':' + category + ':clerk', { route } = course;
  const worldScope = { worldId: 'world:' + scope.seed, profileId: scope.generator };
  const indexedDB = mountainV8DatabaseFactory(ports.indexedDB);
  const citizen = await openWorkplaceCitizen({ ...ports, indexedDB, scope: worldScope, participates,
    placement: { scope, digest: placementSha256 }, placementReceipt: placement, reference: placement.request.evidence,
    ...(needsDistantBankWorkday(source, course) && { continueUnloaded: true, startUnloaded: false }),
    scopeToSite: true, registryGeneration: 'civ-' + category + '-clerk', workplace: id,
    displayName: 'Clerk', appearance: 'aw:root-archivist', biome,
    assignment: { id, occupation: 'clerk', home: route[0], station: route.at(-1), placement: placementSha256 },
    shifts: [route.slice(1), route.slice(0, -1).reverse()], intents: service.intents,
  });
  if (!citizen || !isCurrent()) return null;
  function observe() {
    const status = readCitizen(id), actor = status?.actor;
    if (status?.registrationRevision !== citizen.registrationRevision || status.placementRevision !== citizen.placementRevision ||
        !actor?.grounded || !['idle', 'active'].includes(actor.state)) return null;
    const shift = service.intents.rest.indexOf(status.intent);
    if (shift < 0) return null;
    const endpoint = shift === 0 ? route.at(-1) : route[0];
    if (Math.hypot(...endpoint.map((value, axis) => value - actor.position[axis])) > .18) return null;
    const { point, id: visitId, label } = shift === 0 ? destination : arrival;
    return observeGroundedService({ getWorld, readPlayer: readSchoolPlayer, isCurrent: participates, point,
      floor: course.floor ?? BLOCK.WOOD, source: { id: visitId, label } })?.read() ?? null;
  }
  const { name, instruction, title, recordedMessage } = service;
  return { citizen, lesson: { observe, title, trackingHint: instruction, recordedMessage,
    async connect(readVisit, available) {
      const { openOriginalSchoolStudy } = await import('../age-of-integration/original-school-study.mjs');
      return openOriginalSchoolStudy({ indexedDB, scope: worldScope, readVisit, isCurrent: () => isCurrent() && available(),
        lesson: { id: 'discovery:quest:' + service.destination + scope.site.slice('civ:surface-v1'.length).replaceAll(':', '-'),
          name, description: instruction, instruction, studySource: 'adventure:civic:register',
          classroom: arrival, studyRoom: destination, placement: placementSha256 },
      });
    },
  } };
}

export async function openLedgerClerks(ports, receipts, { roads, catalog }) {
  const world = ports.getWorld(), isCurrent = () => ports.isCurrent() && ports.getWorld() === world;
  const placements = await readLedgerPlacements(world, receipts, catalog, isCurrent);
  const roles = [];
  for (const placement of placements) {
    const role = await openLedgerClerk({ ...ports, isCurrent }, receipts, roads, placement);
    if (role) roles.push(role);
  }
  return isCurrent() ? roles : [];
}
