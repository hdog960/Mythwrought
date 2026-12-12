import { DUNGEON_THEMES11 } from '../aetherwilds/dungeon-morphology-eleven.mjs';
import { dungeonAdvance12, dungeonGraph12 } from '../aetherwilds/dungeons-twelve.mjs';
import { dungeonGraph13, optionalTransition13 } from '../aetherwilds/dungeon-thirteen.mjs';
import { dungeonGraph14, optionalTransition14 } from '../aetherwilds/dungeon-fourteen.mjs';
import { dungeonGraph15, optionalTransition15 } from '../aetherwilds/dungeon-fifteen.mjs';
import { diagnoseUnderground25 } from '../aetherwilds/underground-admission-twentyfive.mjs';
import { undergroundDeviceStep27, undergroundPuzzle27 } from '../aetherwilds/regional-underground-twentyseven.mjs';
import { DIMENSION } from '../aetherwilds/provider.mjs';
import { puzzle22 } from '../aetherwilds/puzzles-twentytwo.mjs';
import { FULL_CUBE, raycastShapes } from '../voxel-shape-interactions.mjs';
import { createAetherwildsCloudGallery } from './aetherwilds-cloud-gallery.mjs';
import { createAetherwildsGaleSanctum } from './aetherwilds-gale-sanctum.mjs';
import { createAetherwildsWhisperBridge, createAetherwildsWindArchive, WHISPER_GATE } from './aetherwilds-whisper-bridge.mjs';
import { createAetherwildsWindReturn, windReturnPortal } from './aetherwilds-wind-return.mjs';
import { createAetherwildsWindCistern, createAetherwildsGaleCouncil, createAetherwildsGaleCouncilReturn,
  WIND_CISTERN_PORTAL, GALE_COUNCIL_PORTAL, GALE_COUNCIL_RETURN_PORTAL } from './aetherwilds-wind-council.mjs';
import { createAetherwildsWindWorkshop, createAetherwildsCloudObservatory, createAetherwildsCloudObservatoryReturn,
  WIND_WORKSHOP_PORTAL, CLOUD_OBSERVATORY_PORTAL, CLOUD_OBSERVATORY_RETURN_PORTAL } from './aetherwilds-wind-observatory.mjs';
import { createAetherwildsPetalVault, createAetherwildsGaleRetreat, createAetherwildsGaleRetreatReturn,
  PETAL_VAULT_PORTAL, GALE_RETREAT_PORTAL, GALE_RETREAT_RETURN_PORTAL } from './aetherwilds-wind-vault.mjs';

export const WIND_RELIQUARY_SITE = 'aw:underground25:entry-trial:2082165618:-1821:-50:-2249:3';
const signedSite = {
  id: WIND_RELIQUARY_SITE,
  anchor: { x: -1821, y: -50, z: -2249 },
  bounds: { L: -1820, R: -1769, F: -2259, B: -2239, minY: -51, maxY: -44 },
};
const generatedSite = {
  id: 'aw:underground25:entry-trial:3456462574:227:-41:-247:3',
  anchor: { x: 227, y: -41, z: -247 },
  bounds: { L: 228, R: 279, F: -257, B: -237, minY: -42, maxY: -35 },
};
const surveyedSite = {
  id: 'aw:underground25:entry-trial:3009692879:1505:-39:1335:3',
  anchor: { x: 1505, y: -39, z: 1335 },
  bounds: { L: 1506, R: 1557, F: 1325, B: 1345, minY: -40, maxY: -33 },
};
export const WIND_ENTRY = dungeonGraph12(0).edges[0];
const galleryEdge = dungeonGraph12(0).edges[1];
export const WIND_SANCTUM = dungeonGraph12(0).edges[2];
export const WIND_BRIDGE = dungeonGraph13(0).edges.find(edge => edge.gate === 'crossing-admission');
export const WIND_ARCHIVE = dungeonGraph13(0).edges.find(edge => edge.gate === 'archive-admission');
export const WIND_RETURN = dungeonGraph13(0).edges.find(edge => edge.gate === 'return-verified');
export const [WIND_CISTERN, GALE_COUNCIL, GALE_COUNCIL_RETURN] = dungeonGraph14(0).edges.slice(6);
export const [WIND_WORKSHOP, CLOUD_OBSERVATORY, CLOUD_OBSERVATORY_RETURN, PETAL_VAULT, GALE_RETREAT, GALE_RETREAT_RETURN] =
  dungeonGraph15(0).edges.slice(9);
export const WIND_BELL_NAMES = Object.freeze(['Low bell', 'Middle bell', 'High bell']);
export const WIND_BELL_SEQUENCE = Object.freeze(puzzle22(0).goal.map(index => WIND_BELL_NAMES[index]));
const matchesCell = (cell, point) => cell[0] === point.x && cell[1] === point.y && cell[2] === point.z;

export function createAetherwildsWindReliquary(composed, { generated = false, surveyed = false } = {}) {
  const { id: site, anchor, bounds } = surveyed ? surveyedSite : generated ? generatedSite : signedSite;
  let view, openView, gallery, sanctum, preparedSanctum, bridge, preparedBridge, archive, preparedArchive;
  let bridgeGate = WHISPER_GATE;
  let returnPassage, preparedReturn;
  let cistern, preparedCistern, council, preparedCouncil, councilReturn, preparedCouncilReturn;
  let workshop, preparedWorkshop, observatory, preparedObservatory, observatoryReturn, preparedObservatoryReturn;
  let vault, preparedVault, retreat, preparedRetreat, retreatReturn, preparedRetreatReturn;
  function originalView() {
    if (view) return view;
    const { plan } = diagnoseUnderground25(composed, anchor.x, anchor.y, anchor.z,
      { experimental: true, kind: 'entry-trial', rotation: 3 });
    if (plan?.id !== site || Object.entries(bounds).some(([edge, value]) => plan.bounds[edge] !== value))
      throw Error('Original Wind Reliquary failed protected placement');
    view = undergroundPuzzle27(composed, plan, { experimental: true });
    if (!view) throw Error('Original Wind Reliquary gate is unavailable');
    return view;
  }
  function priorCell(x, y, z) {
    return archive?.cell(x, y, z) ?? bridge?.cell(x, y, z) ?? sanctum?.cell(x, y, z) ?? gallery?.cell(x, y, z);
  }
  function trialCell(x, y, z) {
    if (x < bounds.L || x > bounds.R || z < bounds.F || z > bounds.B || y < bounds.minY || y > bounds.maxY)
      return undefined;
    return originalView().cell(x, y, z);
  }
  function occupied(x, y, z) {
    return retreatReturn?.cell(x, y, z) ?? observatoryReturn?.cell(x, y, z) ?? councilReturn?.cell(x, y, z) ??
      retreat?.cell(x, y, z) ?? vault?.cell(x, y, z) ?? observatory?.cell(x, y, z) ?? workshop?.cell(x, y, z) ??
      council?.cell(x, y, z) ?? cistern?.cell(x, y, z) ??
      returnPassage?.cell(x, y, z) ?? priorCell(x, y, z) ?? trialCell(x, y, z);
  }
  function cell(x, y, z) {
    return occupied(x, y, z) ?? composed.cell(x, y, z);
  }
  function prepareTrial() {
    openView ??= undergroundPuzzle27(composed, originalView().plan, { experimental: true, open: true });
    return Boolean(openView);
  }
  function openTrial() {
    if (view?.open) return [];
    if (!prepareTrial()) throw Error('Original Wind Reliquary open gate is unavailable');
    view = openView;
    return view.gate.map(({ x, y, z }) => [x, y, z]);
  }
  function admitGallery(bells, ownerRevision) {
    if (gallery || !view?.open || !bells.complete) return [];
    // The persisted bell result came from an observed resident device and an owner commit.
    const transition = dungeonAdvance12(0, { ...galleryEdge, dimension: DIMENSION, resident: true,
      revision: ownerRevision, pending: false, ownerProof: bells.result === 'request-owner-puzzle-verification' });
    if (!transition || transition.from !== bells.room) throw Error('The original Cloud Gallery transition is unavailable');
    gallery = createAetherwildsCloudGallery(composed, view);
    if (generated) {
      const { x, z } = gallery.center;
      bridgeGate = { x, z: z + 11, fromX: x, fromZ: z + 10 };
    }
    return gallery.changed;
  }
  function prepareSanctum(ownerRevision) {
    if (!gallery || !dungeonAdvance12(0, { ...WIND_SANCTUM, dimension: DIMENSION, resident: true,
      revision: ownerRevision, pending: false, ownerProof: true })) return false;
    preparedSanctum ??= createAetherwildsGaleSanctum(composed, gallery, { north: generated });
    return true;
  }
  function openSanctum(ownerRevision) {
    if (sanctum) return [];
    if (!prepareSanctum(ownerRevision)) throw Error('The original Gale Sanctum transition is unavailable');
    sanctum = preparedSanctum;
    return sanctum.changed;
  }
  function prepareBridge(revision) {
    if (!sanctum || !optionalTransition13(0, { ...WIND_BRIDGE, dimension: DIMENSION, resident: true,
      pending: false, ownerProof: true, revision })) return false;
    preparedBridge ??= createAetherwildsWhisperBridge(composed, gallery, { south: generated });
    return Boolean(preparedBridge);
  }
  function openBridge(revision) {
    if (bridge) return [];
    if (!prepareBridge(revision)) throw Error('The original Whisper Bridge transition is unavailable');
    bridge = preparedBridge;
    return bridge.changed;
  }
  function prepareArchive(revision) {
    if (!bridge || !optionalTransition13(0, { ...WIND_ARCHIVE, dimension: DIMENSION, resident: true,
      pending: false, ownerProof: true, revision })) return false;
    preparedArchive ??= createAetherwildsWindArchive(composed, bridge);
    return Boolean(preparedArchive);
  }
  function openArchive(revision) {
    if (archive) return [];
    if (!prepareArchive(revision)) throw Error('The original Wind Archive transition is unavailable');
    archive = preparedArchive;
    return archive.changed;
  }
  function prepareReturn(revision) {
    if (!archive || !optionalTransition13(0, { ...WIND_RETURN, dimension: DIMENSION, resident: true,
      pending: false, ownerProof: true, revision })) return false;
    preparedReturn ??= createAetherwildsWindReturn(composed, { gallery, archive, priorCell, generated });
    return Boolean(preparedReturn);
  }
  function openReturn(revision) {
    if (returnPassage) return [];
    if (!prepareReturn(revision)) throw Error('The original Cloud Gallery return is unavailable');
    returnPassage = preparedReturn;
    return returnPassage.changed;
  }
  function prepareCistern(bells, revision) {
    if (generated || !view?.open || bells?.complete !== true || !optionalTransition14(0, { ...WIND_CISTERN,
      dimension: DIMENSION, resident: true, pending: false, revision,
      ownerProof: bells.result === 'request-owner-puzzle-verification' })) return false;
    preparedCistern ??= createAetherwildsWindCistern(composed, trialCell, occupied);
    return true;
  }
  function openCistern(bells, revision) {
    if (cistern) return [];
    if (!prepareCistern(bells, revision)) throw Error('The original Wind Cistern cannot open');
    cistern = preparedCistern;
    return cistern.changed;
  }
  function prepareCouncil(revision) {
    if (!cistern || !optionalTransition14(0, { ...GALE_COUNCIL, dimension: DIMENSION, resident: true,
      pending: false, revision, ownerProof: true })) return false;
    preparedCouncil ??= createAetherwildsGaleCouncil(composed, cistern, occupied);
    return true;
  }
  function openCouncil(revision) {
    if (council) return [];
    if (!prepareCouncil(revision)) throw Error('The original Gale Council cannot open');
    council = preparedCouncil;
    return council.changed;
  }
  function prepareCouncilReturn(revision) {
    if (!council || !optionalTransition14(0, { ...GALE_COUNCIL_RETURN, dimension: DIMENSION, resident: true,
      pending: false, revision, ownerProof: true })) return false;
    preparedCouncilReturn ??= createAetherwildsGaleCouncilReturn(composed, council, trialCell, occupied);
    return true;
  }
  function openCouncilReturn(revision) {
    if (councilReturn) return [];
    if (!prepareCouncilReturn(revision)) throw Error('The original Gale Council return cannot open');
    councilReturn = preparedCouncilReturn;
    return councilReturn.changed;
  }
  function prepareWorkshop(revision) {
    if (generated || !archive || !optionalTransition15(0, { ...WIND_WORKSHOP, dimension: DIMENSION, resident: true,
      pending: false, revision, ownerProof: true })) return false;
    preparedWorkshop ??= createAetherwildsWindWorkshop(composed, archive, occupied);
    return true;
  }
  function openWorkshop(revision) {
    if (workshop) return [];
    if (!prepareWorkshop(revision)) throw Error('The original Wind instrument workshop cannot open');
    workshop = preparedWorkshop;
    return workshop.changed;
  }
  function prepareObservatory(revision) {
    if (!workshop || !optionalTransition15(0, { ...CLOUD_OBSERVATORY, dimension: DIMENSION, resident: true,
      pending: false, revision, ownerProof: true })) return false;
    preparedObservatory ??= createAetherwildsCloudObservatory(composed, workshop, occupied);
    return true;
  }
  function openObservatory(revision) {
    if (observatory) return [];
    if (!prepareObservatory(revision)) throw Error('The original Cloud observatory cannot open');
    observatory = preparedObservatory;
    return observatory.changed;
  }
  function prepareObservatoryReturn(revision) {
    if (!observatory || !optionalTransition15(0, { ...CLOUD_OBSERVATORY_RETURN, dimension: DIMENSION, resident: true,
      pending: false, revision, ownerProof: true })) return false;
    preparedObservatoryReturn ??= createAetherwildsCloudObservatoryReturn(composed, observatory, archive, occupied);
    return true;
  }
  function openObservatoryReturn(revision) {
    if (observatoryReturn) return [];
    if (!prepareObservatoryReturn(revision)) throw Error('The original Cloud observatory return cannot open');
    observatoryReturn = preparedObservatoryReturn;
    return observatoryReturn.changed;
  }
  function prepareVault(revision) {
    if (!council || !optionalTransition15(0, { ...PETAL_VAULT, dimension: DIMENSION, resident: true,
      pending: false, revision, ownerProof: true })) return false;
    preparedVault ??= createAetherwildsPetalVault(composed, council, occupied);
    return true;
  }
  function openVault(revision) {
    if (vault) return [];
    if (!prepareVault(revision)) throw Error('The original Petal vault cannot open');
    vault = preparedVault;
    return vault.changed;
  }
  function prepareRetreat(revision) {
    if (!vault || !optionalTransition15(0, { ...GALE_RETREAT, dimension: DIMENSION, resident: true,
      pending: false, revision, ownerProof: true })) return false;
    preparedRetreat ??= createAetherwildsGaleRetreat(composed, vault, occupied);
    return true;
  }
  function openRetreat(revision) {
    if (retreat) return [];
    if (!prepareRetreat(revision)) throw Error('The original Gale retreat cannot open');
    retreat = preparedRetreat;
    return retreat.changed;
  }
  function prepareRetreatReturn(revision) {
    if (!retreat || !optionalTransition15(0, { ...GALE_RETREAT_RETURN, dimension: DIMENSION, resident: true,
      pending: false, revision, ownerProof: true })) return false;
    preparedRetreatReturn ??= createAetherwildsGaleRetreatReturn(composed, retreat, council, occupied);
    return true;
  }
  function openRetreatReturn(revision) {
    if (retreatReturn) return [];
    if (!prepareRetreatReturn(revision)) throw Error('The original Gale retreat return cannot open');
    retreatReturn = preparedRetreatReturn;
    return retreatReturn.changed;
  }
  function restoreProgress(record, revision) {
    const changed = [...openTrial(), ...admitGallery(record.bells, revision)];
    const successors = [
      ['sanctum', openSanctum], ['bridge', openBridge], ['archive', openArchive], ['returnGate', openReturn],
      ['cistern', rev => openCistern(record.bells, rev)], ['council', openCouncil], ['councilReturn', openCouncilReturn],
      ['workshop', openWorkshop], ['observatory', openObservatory], ['observatoryReturn', openObservatoryReturn],
      ['vault', openVault], ['retreat', openRetreat], ['retreatReturn', openRetreatReturn],
    ];
    for (const [field, open] of successors) {
      if (record[field]) changed.push(...open(revision));
    }
    return changed;
  }
  function observe(player, eye, facing, resident, terrain) {
    const branch = council && !councilReturn ? GALE_COUNCIL_RETURN_PORTAL : cistern && !council ? GALE_COUNCIL_PORTAL :
      !generated && view?.open && !cistern ? WIND_CISTERN_PORTAL : null;
    const archiveBranch = observatory && !observatoryReturn ? CLOUD_OBSERVATORY_RETURN_PORTAL :
      workshop && !observatory ? CLOUD_OBSERVATORY_PORTAL : !generated && archive && !workshop ? WIND_WORKSHOP_PORTAL : null;
    const vaultBranch = retreat && !retreatReturn ? GALE_RETREAT_RETURN_PORTAL :
      vault && !retreat ? GALE_RETREAT_PORTAL : council && !vault ? PETAL_VAULT_PORTAL : null;
    const atBranch = portal => portal && player?.onGround && Math.floor(player.x) === portal.fromX &&
      Math.floor(player.z) === portal.fromZ && Math.abs(player.feet - (portal.y ?? anchor.y)) <= .06 &&
      resident(portal.fromX, (portal.y ?? anchor.y) - 1, portal.fromZ);
    const access = [branch, archiveBranch, vaultBranch].find(atBranch);
    if (access) {
      const y = access.y ?? anchor.y;
      const hit = raycastShapes(eye, facing, (x, y, z) => resident(x, y, z) ?
        terrain.material(terrain.getVisual(x, y, z)) ?? null : FULL_CUBE, 4.5);
      if (hit && hit.cell[0] === access.x && hit.cell[2] === access.z &&
          hit.cell[1] >= y && hit.cell[1] <= y + 2 && resident(...hit.cell)) {
        const kind = access === archiveBranch ? (observatory ? 'observatory-return' : workshop ? 'observatory' : 'workshop') :
          access === vaultBranch ? (retreat ? 'retreat-return' : vault ? 'retreat' : 'vault') :
            (council ? 'council-return' : cistern ? 'council' : 'cistern');
        return { kind, cell: hit.cell };
      }
    }
    const portal = archive && !returnPassage ? windReturnPortal(gallery, generated) : bridge && !archive ? bridge.archiveGate :
      sanctum && !bridge ? bridgeGate : null;
    if (portal && player?.onGround && Math.floor(player.x) === (portal.fromX ?? portal.x - 1) &&
        Math.floor(player.z) === (portal.fromZ ?? portal.z) && Math.abs(player.feet - anchor.y) <= .06) {
      const hit = raycastShapes(eye, facing, (x, y, z) => resident(x, y, z) ?
        terrain.material(terrain.getVisual(x, y, z)) ?? null : FULL_CUBE, 4.5);
      if (hit && hit.cell[0] === portal.x && hit.cell[2] === portal.z &&
          hit.cell[1] >= anchor.y && hit.cell[1] <= anchor.y + 2 && resident(...hit.cell))
        return { kind: archive ? 'return' : bridge ? 'archive' : 'bridge', cell: hit.cell };
    }
    const galleryPosition = !sanctum && player && gallery?.observe(player);
    if (galleryPosition && resident(galleryPosition.x, galleryPosition.y - 1, galleryPosition.z))
      return { kind: 'gallery', position: galleryPosition };
    if (!player?.onGround || player.x < bounds.L || player.x > bounds.R + 1 || player.z < bounds.F ||
        player.z > bounds.B + 1 || Math.abs(player.feet - anchor.y) > .06) return null;
    const current = originalView();
    const position = { x: Math.floor(player.x), y: anchor.y, z: Math.floor(player.z) };
    if (!resident(position.x, position.y - 1, position.z)) return null;
    const hit = raycastShapes(eye, facing, (x, y, z) => resident(x, y, z) ?
      terrain.material(terrain.getVisual(x, y, z)) ?? null : FULL_CUBE, 4.5);
    if (!hit || !resident(...hit.cell)) return null;
    if (!current.open) {
      if (position.x >= current.gate[0].x || !current.gate.some(point => matchesCell(hit.cell, point))) return null;
      return { kind: 'entry', position, cell: hit.cell };
    }
    const ordinal = current.devices.findIndex(device => matchesCell(hit.cell, device.interaction) &&
      matchesCell([position.x, position.y, position.z], device.approach));
    return ordinal < 0 ? null : { kind: 'bell', ordinal, position, cell: hit.cell };
  }
  function ring(bells, target) {
    const device = view?.open && view.devices[target.ordinal];
    if (!device || !matchesCell(target.cell, device.interaction)) return null;
    return undergroundDeviceStep27(view, bells, { device: device.id, position: target.position,
      hit: device.interaction, action: device.action, expectedRevision: bells.revision,
      dimension: DIMENSION, room: WIND_ENTRY.to, resident: true, pending: false });
  }
  function entranceName({ x, feet, z, onGround }) {
    const pose = { x, feet, z, onGround };
    return retreatReturn?.nameAt(pose) ?? retreat?.nameAt(pose) ?? vault?.nameAt(pose) ??
      observatoryReturn?.nameAt(pose) ?? observatory?.nameAt(pose) ?? workshop?.nameAt(pose) ??
      councilReturn?.nameAt(pose) ?? council?.nameAt(pose) ?? cistern?.nameAt(pose) ??
      returnPassage?.nameAt(pose) ?? archive?.nameAt(pose) ?? bridge?.nameAt(pose) ??
      sanctum?.nameAt(pose) ?? gallery?.nameAt(pose) ??
      (onGround && Math.abs(x - anchor.x - .5) <= 6 && Math.abs(z - anchor.z - .5) <= 2 &&
        Math.abs(feet - anchor.y) <= 1 ? DUNGEON_THEMES11[0] : null);
  }
  if (generated) originalView();
  return Object.freeze({ metadata: composed.metadata, site, fullWindChain: !generated, cell, entranceName, observe, prepareTrial, openTrial, admitGallery,
    prepareSanctum, openSanctum, prepareBridge, openBridge, prepareArchive, openArchive, prepareReturn, openReturn,
    prepareCistern, openCistern, prepareCouncil, openCouncil, prepareCouncilReturn, openCouncilReturn,
    prepareWorkshop, openWorkshop, prepareObservatory, openObservatory, prepareObservatoryReturn, openObservatoryReturn,
    prepareVault, openVault, prepareRetreat, openRetreat, prepareRetreatReturn, openRetreatReturn, restoreProgress, ring });
}
