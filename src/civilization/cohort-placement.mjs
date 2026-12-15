import { withVillagePlacementOwner } from './placement-owner.mjs';
import { matchesVillagePlacementPlans } from './placement-stage.mjs';
import { hearthPlotReservation, prepareCityServicePlacement, prepareHearthCityPlacement, prepareHearthTownPlacement,
  prepareHearthVillagePlacement } from './village-plot.mjs';

// Authorize the canonical native placement against the same geometry and
// collision-source revision that were used for the preflight of every plot.
export function prepareHearthVillageCohort(options) {
  return prepareHearthCohort(options, 8, prepareHearthVillagePlacement);
}

export function prepareHearthTownCohort(options) {
  return prepareHearthCohort(options, 16, prepareHearthTownPlacement);
}

export function prepareHearthCityCohort(options) {
  return prepareHearthCohort(options, 30, prepareHearthCityPlacement);
}

function prepareHearthCohort({ getWorld, site, plots, planBuildingPlacement, supportApproach = false,
  sourceIsCurrent = () => true, isReserved = () => false }, limit, preparePlot) {
  if (!sourceIsCurrent()) return { ok: false, state: 'stale-survey' };
  const world = getWorld();
  const { generator } = world.base?.generationProfile ?? {};
  const scope = Object.freeze({ site: site.id, seed: world.seed, generator });
  if (!Array.isArray(plots) || plots.length < 1 || plots.length > limit)
    return { ok: false, state: 'invalid-cohort' };
  const plans = plots.map(({ candidate }) => structuredClone(candidate.plan));
  if (new Set(plans.map(plan => plan.canonicalId)).size !== plans.length)
    return { ok: false, state: 'duplicate-building' };
  const reserves = plots.map(({ candidate }) => hearthPlotReservation(candidate));
  const checks = plots.map(({ contract, candidate, tradeApproach, supportApproach: supported = supportApproach,
    detourApproach, screenPose, adaptEntranceTerrain, adaptFootingTerrain, adaptFootprintTerrain }, index) => {
    const prepare = preparePlot === prepareHearthCityPlacement && tradeApproach ? prepareCityServicePlacement : preparePlot;
    return prepare(getWorld, site, contract, planBuildingPlacement, candidate, {
      tradeApproach, supportApproach: supported, detourApproach, screenPose, adaptEntranceTerrain, adaptFootingTerrain, adaptFootprintTerrain,
      isReserved: (x, z) => isReserved(x, z) || reserves.some((covers, other) => other !== index && covers(x, z)),
    });
  });
  const refused = checks.find(check => !check.ok);
  if (refused) return { ok: false, state: refused.reason };

  const stale = () => {
    if (!sourceIsCurrent()) return 'stale-survey';
    for (const check of checks) {
      const failure = check.checkRevision();
      if (failure) return failure.reason;
    }
    return null;
  };
  async function place({ record, pavingRecord, writeNative, verifyWriteAuthority, checkBeforeWrite, settleStaged, ...options }) {
    if (checkBeforeWrite !== undefined && typeof checkBeforeWrite !== 'function' ||
        settleStaged !== undefined && typeof settleStaged !== 'function' ||
        typeof writeNative !== 'function' || typeof verifyWriteAuthority !== 'function')
      throw TypeError('Expected scoped village placement host');
    const result = await withVillagePlacementOwner({ ...options, scope,
      verifyWriteAuthority: identity => !stale() && verifyWriteAuthority(identity) === true }, async owner => {
      if (!matchesVillagePlacementPlans(record, scope, plans)) return { ok: false, state: 'unmatched-stage' };
      if (checkBeforeWrite) {
        const refusal = await checkBeforeWrite(owner);
        if (refusal) return refusal;
      }
      for (const check of checks) {
        const latest = check.recheck();
        if (!latest.ok) return { ok: false, state: latest.reason };
      }
      const prepared = await owner.prepare(record, { pavingRecord });
      if (prepared.state !== 'prior') return prepared;
      const written = await owner.apply(writeNative);
      return written.state === 'staged' && settleStaged ? settleStaged(owner) : written;
    });
    const failure = result.state === 'write-authority' ? stale() : null;
    return failure ? { ok: false, state: failure } : result;
  }
  return Object.freeze({ ok: true, place });
}
