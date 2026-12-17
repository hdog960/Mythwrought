import { planRelicEligibility, ROD_RECIPE_PROPOSAL } from '../aetherwilds/gateway.mjs';
import { openGameplayTransactions } from '../age-of-integration/gameplay-transactions.mjs';
import { aetherheartActor as actorId, aetherheartItem as item, aetherheartLedger,
  aetherheartSource as source, projectAetherheartClaim } from '../duplicative-rpg/aetherheart-receipt.mjs';
import { isAetherwildsRelicGenerator, WORLD_ASCENSION_AETHERWILDS_RELIC_GENERATOR } from '../environment-ground.mjs';
import { BLOCK, collides, raycast } from '../voxel.mjs';
import { createPrivateAetherwildsOre } from './aetherwilds-ore.mjs';
import { createAetherwildsCrossingOwner } from './aetherwilds-crossing-owner.mjs';
import { createAetherwildsHarvestOwner } from './aetherwilds-local-harvest.mjs';
import { AETHERWILDS_FLORA_RENEWALS, aetherwildsRenewalRecords,
  createAetherwildsFloraRenewalOwner } from './aetherwilds-flora-renewal.mjs';
import { createAetherwildsSeedPropagationOwner } from './aetherwilds-seed-propagation.mjs';
import { createAetherwildsPositionOwner } from './aetherwilds-position.mjs';
import { createAetherwildsFirstPairOwner } from './aetherwilds-first-pair-owner.mjs';
import { createAetherwildsWindTrialOwner } from './aetherwilds-wind-trial-owner.mjs';
import { createAetherwildsRootMazeOwner } from './aetherwilds-root-maze-owner.mjs';
import { createAetherwildsSporeTrialOwner } from './aetherwilds-spore-trial-owner.mjs';
import { createAetherwildsRegionalTrialOwner } from './aetherwilds-regional-trial-owner.mjs';
import { createAetherwildsRegionalCrossingOwner, createAetherwildsRegionalReservoirOwner } from './aetherwilds-regional-crossing-owner.mjs';
import { createAetherwildsWorkplaceInventoryOwner, LEAF_WEAVING, SEED_EXCHANGE } from './aetherwilds-workplace-inventory.mjs';
import { createAetherwildsCanopyHealer } from './aetherwilds-canopy-aid.mjs';
import { createAetherwildsArchivistOwner } from './aetherwilds-archivist-lore.mjs';
import { createAetherwildsHealthHost, validAetherwildsHealth } from './aetherwilds-health-owner.mjs';

const craftSource = 'aetherwilds:lightning-rod';
const installSource = 'aetherwilds:rod-installation';
const reach = 4.5;
const { inputs, output } = ROD_RECIPE_PROPOSAL;

function craftInventory(inventory) {
  if (inventory[output] || !inputs.every(({ item, quantity }) => inventory[item] >= quantity)) return null;
  const next = { ...inventory };
  for (const { item, quantity } of inputs) next[item] -= quantity;
  return { ...next, [output]: 1 };
}

export function privateAetherwildsRodStatus(state) {
  return state.rodInstallation ? 'installed' : state.inventory[output] === 1 ? 'crafted' :
    !state.ore?.pending && craftInventory(state.inventory) ? 'ready' : 'missing-materials';
}

export function observeAetherwildsPedestal(world, player, eye, facing, resident, readRevision) {
  const site = world.base?.aetherwildsGatewaySite;
  if (!site?.artifactEligible || !player?.onGround ||
      ![player.x, player.feet, player.z].every(Number.isFinite)) return null;
  const { x, y, z } = site.pedestal;
  const offset = [x + .5 - eye[0], y + .5 - eye[1], z + .5 - eye[2]];
  const distance = Math.hypot(...offset);
  if (distance > reach || distance <= .01 || offset.reduce((dot, delta, axis) => dot + delta * facing[axis], 0) < distance * .99 ||
      !resident(x, y, z) || !resident(x, y - 2, z) ||
      !resident(Math.floor(player.x), Math.floor(player.feet - .05), Math.floor(player.z)) ||
      !collides(world, player.x, player.feet - .05, player.z)) return null;
  const revision = readRevision();
  const materialAt = level => world.base.aetherwildsGatewayMaterial(world.get(x, level, z))?.symbol;
  if (world.get(x, y, z) !== BLOCK.AIR || materialAt(y - 1) !== 'aw:veil-metal' ||
      materialAt(y - 2) !== 'aw:aetherstone' ||
      raycast(world, eye, offset, distance, { includeNaturalPack2Water: true }) ||
      readRevision() !== revision) return null;
  return { site, revision };
}

export async function openPrivateAetherwildsRelic({ indexedDB, site, seed, readPedestal, verifyWriter,
  generation = WORLD_ASCENSION_AETHERWILDS_RELIC_GENERATOR, oreHost, rodHost, healthHost, temporalCapture, readSettlingPedestal }) {
  if (!isAetherwildsRelicGenerator(generation)) throw new Error('Unsupported Aetherwilds relic generation');
  if (temporalCapture && (typeof readSettlingPedestal !== 'function' || oreHost || rodHost || healthHost ||
      temporalCapture.session?.original?.seed !== seed ||
      temporalCapture.session.original.generator !== generation ||
      temporalCapture.world.base?.aetherwildsGatewaySite !== site))
    throw new Error('Duplicative RPG requires the current lifetime’s original pedestal owner');
  const scope = { worldId: 'world:' + seed, profileId: 'private-aetherwilds', generation };
  const lifetime = temporalCapture?.session.player.id;
  const current = () => verifyWriter() === true && (lifetime === undefined || temporalCapture.session.player.id === lifetime);
  const observe = request => {
    const at = !current() ? null : temporalCapture && request && temporalCapture.authorizesOwnerRead(aetherheartLedger, request) ?
      readSettlingPedestal(request) : readPedestal();
    return at?.site === site ? at : null;
  };
  const evidence = revision => JSON.stringify({ siteId: site.id, pedestal: site.pedestal, revision });
  const rodClaim = site.id + ':rod';
  const installationClaim = site.id + ':rod-installed';
  const atAnchor = () => {
    const observed = current() ? rodHost?.observeAnchor() : null;
    return observed?.pair && observed.pair === rodHost.pair ? observed : null;
  };
  const installEvidence = revision => JSON.stringify({ pair: rodHost.pair, revision });
  function matchesInstallation(request) {
    const at = atAnchor();
    return at && request.source === installSource && request.attemptId === installationClaim &&
      request.sourceRevision === 'terrain:' + at.revision && request.evidence === installEvidence(at.revision);
  }
  const matches = (request, expectedSource, attemptId) => {
    const at = observe(request);
    return at && request.source === expectedSource && request.attemptId === attemptId &&
      request.sourceRevision === 'terrain:' + at.revision && request.evidence === evidence(at.revision) ? at : null;
  };
  const ore = oreHost && createPrivateAetherwildsOre({ site, actorId, ...oreHost });
  const crossing = rodHost?.crossing && createAetherwildsCrossingOwner({ pair: rodHost.pair, actorId, ...rodHost.crossing });
  const flora = rodHost?.readPlant && createAetherwildsHarvestOwner(site, actorId, seed, rodHost.readPlant, { generator: generation });
  const renewalOwners = new Map(flora && rodHost.readGrowthTime ?
    AETHERWILDS_FLORA_RENEWALS.map(renewal => [renewal, createAetherwildsFloraRenewalOwner(
      site, actorId, seed, rodHost.readPlant, rodHost.readGrowthTime, renewal, { generator: generation })]) : []);
  const renewalForSource = source => renewalOwners.get(AETHERWILDS_FLORA_RENEWALS.find(renewal => renewal.source === source));
  const propagation = rodHost?.readSeedPlot && rodHost.readGrowthTime &&
    createAetherwildsSeedPropagationOwner(site, actorId, seed, rodHost.readSeedPlot, rodHost.readGrowthTime, { generator: generation });
  const position = rodHost?.readPosition && createAetherwildsPositionOwner(actorId, seed, rodHost.readPosition,
    rodHost.readWildlife ?? (() => null), rodHost.readStrike, rodHost.readSkyRoute, { generator: generation });
  const firstPair = rodHost?.firstPair && createAetherwildsFirstPairOwner({ pair: rodHost.pair, actorId, ...rodHost.firstPair });
  const windTrial = rodHost?.windTrial && createAetherwildsWindTrialOwner(actorId, rodHost.windTrial);
  const rootMaze = rodHost?.rootMaze && createAetherwildsRootMazeOwner(actorId, rodHost.rootMaze);
  const sporeTrial = rodHost?.sporeTrial && createAetherwildsSporeTrialOwner(actorId, rodHost.sporeTrial);
  const regionalTrial = rodHost?.regionalTrial && createAetherwildsRegionalTrialOwner(actorId, rodHost.regionalTrial);
  const regionalCrossing = rodHost?.regionalCrossing && createAetherwildsRegionalCrossingOwner(actorId, rodHost.regionalCrossing);
  const regionalReservoir = rodHost?.regionalReservoir && createAetherwildsRegionalReservoirOwner(actorId, rodHost.regionalReservoir);
  const archivist = rodHost?.readArchivist && createAetherwildsArchivistOwner(actorId, rodHost.readArchivist);
  const workplaceInventory = [
    [SEED_EXCHANGE, rodHost?.readSeedTrader],
    [LEAF_WEAVING, rodHost?.readLeafWeaver],
  ].map(([action, observe]) => [action.field, observe && createAetherwildsWorkplaceInventoryOwner(actorId, observe, action)]);
  const acceptsWorkplaceInventory = source => workplaceInventory.find(([, service]) => service?.handles(source))?.[1];
  const healer = rodHost?.readCanopyHealer && createAetherwildsCanopyHealer({ scope, actorId, observe: rodHost.readCanopyHealer });
  const initial = JSON.stringify({ claimedSite: null, inventory: { [item]: 0 } });
  const optionalState = ['ore', 'rodInstallation', 'crossing', 'harvestedFlora', 'minedResources', 'seedPropagation', 'aetherwildsPosition', 'firstPair',
    'windReliquary', 'rootMaze', 'sporeTrial', 'regionalTrials', 'regionalBranches', 'regionalCouncils', 'elderwoodLore',
    'elderwoodTrades', 'elderwoodWeavings', 'health', 'healthPending', ...AETHERWILDS_FLORA_RENEWALS.map(renewal => renewal.field)];
  function validate(raw) {
    const state = JSON.parse(raw);
    const hasInstallation = Object.hasOwn(state, 'rodInstallation');
    const count = state.claimedSite === null ? 0 : state.claimedSite === site.id ? 1 : -1;
    if (count < 0 || !state.inventory ||
        Object.keys(state).length !== 2 + optionalState.filter(key => Object.hasOwn(state, key)).length) return false;
    if (!validAetherwildsHealth(state)) return false;
    if (Object.hasOwn(state, 'ore') && !ore?.validate(state.ore)) return false;
    if (Object.hasOwn(state, 'firstPair') && (!hasInstallation || !firstPair?.validate(state.firstPair))) return false;
    if (Object.hasOwn(state, 'aetherwildsPosition') && (!state.crossing || !position?.validate(state.aetherwildsPosition))) return false;
    if (Object.hasOwn(state, 'harvestedFlora') && (!hasInstallation || !flora?.validate(state.harvestedFlora))) return false;
    if (Object.hasOwn(state, 'minedResources') && (!hasInstallation || !flora?.validateMined(state.minedResources))) return false;
    if (Object.hasOwn(state, 'windReliquary') && (!state.crossing || !windTrial?.validate(state.windReliquary))) return false;
    if (Object.hasOwn(state, 'rootMaze') && (!state.crossing || !rootMaze?.validate(state.rootMaze))) return false;
    if (Object.hasOwn(state, 'sporeTrial') && (!state.crossing || !sporeTrial?.validate(state.sporeTrial))) return false;
    if (Object.hasOwn(state, 'regionalTrials') && (!state.crossing || !regionalTrial?.validate(state.regionalTrials))) return false;
    if (Object.hasOwn(state, 'regionalBranches') && (!state.crossing || !regionalCrossing?.validate(state.regionalBranches, state))) return false;
    if (Object.hasOwn(state, 'regionalCouncils') && (!state.crossing || !regionalReservoir?.validate(state.regionalCouncils, state))) return false;
    if (Object.hasOwn(state, 'elderwoodLore') && (!state.crossing || !archivist?.validate(state.elderwoodLore))) return false;
    const acquired = { [item]: count, ...(state.ore ? ore.oreCounts(state.ore.mined) : {}),
      ...(flora ? flora.counts([...(state.harvestedFlora ?? []), ...(state.minedResources ?? [])]) : {}) };
    for (const renewal of AETHERWILDS_FLORA_RENEWALS) {
      if (!Object.hasOwn(state, renewal.field)) continue;
      const saved = state[renewal.field];
      if (!hasInstallation || !renewalOwners.get(renewal)?.validate(saved)) return false;
      for (const record of aetherwildsRenewalRecords(saved)) {
        const count = (acquired[record.item] ?? 0) + record.count;
        if (!Number.isSafeInteger(count)) return false;
        acquired[record.item] = count;
      }
    }
    if (Object.hasOwn(state, 'seedPropagation')) {
      if (!hasInstallation || !propagation?.validate(state.seedPropagation)) return false;
      for (const plot of state.seedPropagation) {
        if (!Number.isSafeInteger(acquired[plot.item]) || acquired[plot.item] < 1) return false;
        if (plot.readyAt !== null) acquired[plot.item]--;
      }
    }
    if (hasInstallation && (!rodHost || JSON.stringify(state.rodInstallation) !== JSON.stringify(rodHost.pair))) return false;
    if (Object.hasOwn(state, 'crossing') && (!hasInstallation || !crossing?.validate(state.crossing))) return false;
    let expected = state.inventory[output] === 1 || hasInstallation ? craftInventory(acquired) : acquired;
    if (hasInstallation && expected) expected[output] = 0;
    for (const [field, service] of workplaceInventory) {
      if (!Object.hasOwn(state, field)) continue;
      if (!service || !state.crossing) return false;
      expected = service.inventoryAfter(expected, state[field]);
    }
    return Boolean(expected) && Object.keys(state.inventory).length === Object.keys(expected).length &&
      Object.entries(expected).every(([name, quantity]) => state.inventory[name] === quantity);
  }
  const baseHost = { scope,
    readContext: () => ({ ...scope, actorId, writable: true, active: current(), mode: 'survival' }),
    canInitialize: current, initialState: initial, validateState: validate,
    plan(request, raw) {
      const state = JSON.parse(raw);
      if (ore?.handles(request.source)) return ore.plan(request, state);
      if (crossing?.handles(request.source)) return crossing.plan(request, state);
      if (flora?.handles(request.source)) return flora.plan(request, state);
      if (propagation?.handles(request.source)) return propagation.plan(request, state);
      const renewal = renewalForSource(request.source);
      if (renewal) return renewal.plan(request, state);
      if (position?.handles(request.source)) return position.plan(request, state);
      if (firstPair?.handles(request.source)) return firstPair.plan(request, state);
      if (windTrial?.handles(request.source)) return windTrial.plan(request, state);
      if (rootMaze?.handles(request.source)) return rootMaze.plan(request, state);
      if (sporeTrial?.handles(request.source)) return sporeTrial.plan(request, state);
      if (regionalTrial?.handles(request.source)) return regionalTrial.plan(request, state);
      if (regionalCrossing?.handles(request.source)) return regionalCrossing.plan(request, state);
      if (regionalReservoir?.handles(request.source)) return regionalReservoir.plan(request, state);
      if (archivist?.handles(request.source)) return archivist.plan(request, state);
      if (healer?.handles(request.source)) return healer.plan(request, raw);
      const workplace = acceptsWorkplaceInventory(request.source);
      if (workplace) return workplace.plan(request, state);
      if (request.source === installSource) {
        if (!matchesInstallation(request) || state.ore?.pending || privateAetherwildsRodStatus(state) !== 'crafted') return null;
        return { claim: installationClaim, state: JSON.stringify({ ...state,
          inventory: { ...state.inventory, [output]: 0 }, rodInstallation: rodHost.pair,
          ...(firstPair ? { firstPair: null } : {}) }),
          outcome: JSON.stringify({ installed: rodHost.pair }) };
      }
      if (request.source === craftSource) {
        if (!matches(request, craftSource, rodClaim) || privateAetherwildsRodStatus(state) !== 'ready') return null;
        return { claim: rodClaim, state: JSON.stringify({ ...state, inventory: craftInventory(state.inventory) }),
          outcome: JSON.stringify({ inputs, output: { item: output, quantity: 1 } }) };
      }
      const at = matches(request, source, site.id);
      if (!at) return null;
      const proposal = planRelicEligibility({ gateway: { ...site, ok: true },
        observation: { siteId: site.id, loaded: true, pedestalReachable: true, claimed: state.claimedSite !== null,
          revision: at.revision } });
      if (!proposal.ok || proposal.command.siteId !== site.id || proposal.command.itemProposal !== item ||
          proposal.command.expectedRevision !== at.revision) return null;
      return { claim: site.id, state: JSON.stringify({ ...state, claimedSite: site.id,
        inventory: { ...state.inventory, [item]: 1 } }), outcome: JSON.stringify({ item, quantity: 1 }) };
    },
    commitGuard(prior, _next, request) {
      if (!request) return false;
      if (ore?.handles(request.source)) return Boolean(ore.plan(request, JSON.parse(JSON.parse(prior).state)));
      if (flora?.handles(request.source)) return Boolean(flora.matches(request));
      if (propagation?.handles(request.source)) return Boolean(propagation.plan(request, JSON.parse(JSON.parse(prior).state)));
      const renewal = renewalForSource(request.source);
      if (renewal) return Boolean(renewal.plan(request, JSON.parse(JSON.parse(prior).state)));
      if (position?.handles(request.source)) return Boolean(position.plan(request, JSON.parse(JSON.parse(prior).state)));
      if (firstPair?.handles(request.source)) return Boolean(firstPair.plan(request, JSON.parse(JSON.parse(prior).state)));
      if (windTrial?.handles(request.source)) return Boolean(windTrial.plan(request, JSON.parse(JSON.parse(prior).state)));
      if (rootMaze?.handles(request.source)) return Boolean(rootMaze.plan(request, JSON.parse(JSON.parse(prior).state)));
      if (sporeTrial?.handles(request.source)) return Boolean(sporeTrial.plan(request, JSON.parse(JSON.parse(prior).state)));
      if (regionalTrial?.handles(request.source)) return Boolean(regionalTrial.plan(request, JSON.parse(JSON.parse(prior).state)));
      if (regionalCrossing?.handles(request.source)) return Boolean(regionalCrossing.plan(request, JSON.parse(JSON.parse(prior).state)));
      if (regionalReservoir?.handles(request.source)) return Boolean(regionalReservoir.plan(request, JSON.parse(JSON.parse(prior).state)));
      if (archivist?.handles(request.source)) return Boolean(archivist.plan(request, JSON.parse(JSON.parse(prior).state)));
      if (healer?.handles(request.source)) return Boolean(healer.plan(request, JSON.parse(prior).state));
      const workplace = acceptsWorkplaceInventory(request.source);
      if (workplace) return Boolean(workplace.plan(request, JSON.parse(JSON.parse(prior).state)));
      if (crossing?.handles(request.source)) return crossing.verifiesPrior(prior, request) &&
        Boolean(crossing.plan(request, JSON.parse(JSON.parse(prior).state)));
      if (request.source === installSource) return Boolean(matchesInstallation(request));
      if (request.source === craftSource) return Boolean(matches(request, craftSource, rodClaim));
      return Boolean(matches(request, source, site.id));
    },
  };
  const health = healthHost && createAetherwildsHealthHost(baseHost, { actorId, ...healthHost });
  const owner = await openGameplayTransactions({ indexedDB, ...(health?.host ?? baseHost) });
  const binding = temporalCapture && { ledger: aetherheartLedger, owner,
    map: (accepted, row, saved) => projectAetherheartClaim(site, accepted, row, saved) };
  if (binding) {
    try { await temporalCapture.recoverOwner(binding); }
    catch (error) { owner.close(); throw error; }
  }
  async function prepare(allowInitialization) {
    const snapshot = await owner.snapshot();
    if (snapshot.ok || snapshot.reason !== 'missing-profile') return snapshot;
    if (!allowInitialization()) return { ok: false, reason: 'source-unavailable' };
    const initialized = await owner.initialize();
    return initialized.ok || initialized.reason === 'already-initialized' ? owner.snapshot() : initialized;
  }
  async function settlePedestal(action, claim, initialize) {
    if (binding && !current()) return { ok: false, reason: 'source-unavailable' };
    if (binding && action !== source) return { ok: false, reason: 'unqualified-lifetime-source' };
    const recovered = binding && await temporalCapture.recoverOwner(binding);
    if (recovered?.ok) return recovered;
    const at = observe();
    if (!at) return { ok: false, reason: 'pedestal-unavailable' };
    const snapshot = await (initialize ? prepare(observe) : owner.snapshot());
    if (!snapshot.ok) return snapshot;
    if (observe()?.revision !== at.revision) return { ok: false, reason: 'pedestal-changed' };
    const prior = JSON.parse(snapshot.raw).receipts.find(receipt => receipt.claim === claim);
    if (prior) {
      if (binding && temporalCapture.session.canonicalRevision(aetherheartLedger) !== prior.revision)
        throw Error('Original Aetherheart receipt requires lifetime recovery');
      return owner.recover(prior.request);
    }
    const request = { actorId, source: action, attemptId: claim, expectedRevision: snapshot.revision,
      sourceRevision: 'terrain:' + at.revision, evidence: evidence(at.revision) };
    return binding ? temporalCapture.commitOwner(binding, request) : owner.commit(request);
  }
  return Object.freeze({
    close: owner.close,
    read: owner.read,
    ...(health ? { bindHealth: () => health.bind(owner) } : {}),
    ...(ore ? {
      recoverOre: () => ore.recover(owner),
      async harvest(cell, mine) {
        const snapshot = await prepare(() => oreHost.observeOre(cell));
        return snapshot.ok ? ore.harvest(owner, cell, mine) : snapshot;
      },
    } : {}),
    ...(crossing ? {
      cross: () => crossing.use(owner),
      recoverCrossing: () => crossing.recover(owner),
    } : {}),
    ...(flora ? { gather: () => {
      const target = rodHost.readPlant();
      const renewal = AETHERWILDS_FLORA_RENEWALS.find(renewal => target?.[renewal.observation]);
      return (renewalOwners.get(renewal) ?? flora).gather(owner);
    } } : {}),
    ...(propagation ? { propagate: action => propagation.perform(owner, action) } : {}),
    ...(position ? { savePosition: () => position.save(owner), strikeCreature: () => position.strike(owner),
      transferSkyRoute: () => position.transfer(owner) } : {}),
    ...(firstPair ? { pairRod: () => firstPair.pairRod(owner) } : {}),
    ...(windTrial ? { actOnWindTrial: () => windTrial.act(owner) } : {}),
    ...(rootMaze ? { actOnRootMaze: () => rootMaze.act(owner) } : {}),
    ...(sporeTrial ? { actOnSporeTrial: () => sporeTrial.act(owner) } : {}),
    ...(regionalTrial ? { actOnRegionalTrial: () => regionalTrial.act(owner) } : {}),
    ...(regionalCrossing ? { actOnRegionalCrossing: () => regionalCrossing.act(owner) } : {}),
    ...(regionalReservoir ? { actOnRegionalReservoir: () => regionalReservoir.act(owner) } : {}),
    ...(archivist ? { readArchivistLore: () => archivist.speak(owner) } : {}),
    ...(healer ? { receiveCanopyAid: () => healer.treat(owner) } : {}),
    performWorkplaceInventory(source) {
      return acceptsWorkplaceInventory(source)?.perform(owner) ?? { ok: false, reason: 'workplace-action-unavailable' };
    },
    claim: () => settlePedestal(source, site.id, true),
    craftRod: () => settlePedestal(craftSource, rodClaim, false),
    async installRod() {
      const at = atAnchor();
      if (!at) return { ok: false, reason: 'rod-anchor-unavailable' };
      const snapshot = await owner.snapshot();
      if (!snapshot.ok) return snapshot;
      if (atAnchor()?.revision !== at.revision) return { ok: false, reason: 'rod-anchor-changed' };
      const prior = JSON.parse(snapshot.raw).receipts.find(receipt => receipt.claim === installationClaim);
      return prior ? owner.recover(prior.request) : owner.commit({
        actorId, source: installSource, attemptId: installationClaim, expectedRevision: snapshot.revision,
        sourceRevision: 'terrain:' + at.revision, evidence: installEvidence(at.revision),
      });
    },
  });
}
