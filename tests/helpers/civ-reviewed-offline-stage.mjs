// This guard belongs only to actual installed Prestige runners; normal Alpha has no dependency on it.
export function assertPrestigeQualificationLaunch(env=process.env){
 if(env.MW_PRESTIGE_QUALIFICATION!=='1')throw Error('Prestige actual launch requires controlled installed dispatch (MW_PRESTIGE_QUALIFICATION=1)');
 return true;
}
// Explicit isolated runner opt-in; each warm/cold browser context must arm before navigation.
export async function armPrestigeQualification(page,origin,identity,expected){
 if(process.env.MW_PRESTIGE_QUALIFICATION!=='1')return false;
 const u=new URL(origin),valid=/^[a-f0-9]{64}$/;
 if(!['127.0.0.1','localhost'].includes(u.hostname)||u.origin!==origin||!Number.isSafeInteger(identity?.seed)||identity.generator!=='mythwrought-world-ascension-v120'||!identity.site?.startsWith('civ:surface-v1:'+identity.seed+':')||!Array.isArray(expected)||expected.length!==2||!expected.every(x=>valid.test(x)))throw Error('Invalid isolated Prestige qualification origin or receipt');
 await page.addInitScript(({origin,marker})=>{if(location.origin===origin)Object.defineProperty(globalThis,'__mythwroughtPrestigeQualification',{value:Object.freeze(marker),enumerable:false,writable:false,configurable:false});},{origin,marker:{site:identity.site,seed:identity.seed,generator:identity.generator,placementSha256:expected[0],pavedStageSha256:expected[1]}});return true;
}
export async function verifyPrestigeQualification(page,identity,expected){
 if(process.env.MW_PRESTIGE_QUALIFICATION!=='1')return null;
 const status=await page.evaluate(()=>window.__mythwroughtTest?.prestigeQualificationEcologyStatus());
 if(!status?.active||status.naturalBirthAllowed!==false||status.site!==identity.site||status.seed!==identity.seed||status.generator!==identity.generator||status.placementSha256!==expected[0]||status.pavedStageSha256!==expected[1])throw Error('Isolated Prestige ambient birth suspension not authenticated');return status;
}
/** Mount the exact receipt pair in an isolated installed browser for scoped service qualification. */
export async function recoverScopedSettlementFixture(page, { identity, placement, paving, expected, name, requireExistingBefore = false, detachedJournal }) {
  return page.evaluate(async ({ identity, placement, paving, expected, name, requireExistingBefore, detachedJournal }) => {
    const [{ mountainV8Storage, setMountainV8Active }, { withVillagePlacementOwner },
      { recoverReviewedVillagePlacement }, { openVillagePlacementStage }, { readVillagePlacementSave, villagePlacementSaveKeys },
      { enableOrdinarySettlementSlot, readOrdinarySettlementIndex, storeOrdinarySettlementLocation }, { SELECTED_SEED_KEY }] = await Promise.all([
      import('/src/manual-biomes/mountain-v8-isolated-storage.mjs'), import('/src/civilization/placement-owner.mjs'),
      import('/src/civilization/service-placement.mjs'), import('/src/civilization/placement-stage.mjs'),
      import('/src/civilization/placement-save-repair.mjs'), import('/src/civilization/ordinary-settlement-index.mjs'), import('/src/seeds.mjs'),
    ]);
    const storage = mountainV8Storage(localStorage);
    const { stage } = openVillagePlacementStage(placement, identity);
    const { stage: roads } = openVillagePlacementStage(paving, identity);
    const scope = { ...identity, isolated: true };
    const saveOptions = { includePack3: Object.hasOwn(stage.before, 'pack3'),
      includeConstructionFence: Object.hasOwn(stage.before, 'constructionFence') };
    const saveKeys = villagePlacementSaveKeys(scope.seed, detachedJournal ? saveOptions : { includePack3: saveOptions.includePack3 });
    if (requireExistingBefore) {
      const actual = readVillagePlacementSave(storage, scope.seed, saveOptions);
      for (const [owner, values] of Object.entries(stage.before))
        if (JSON.stringify(actual[owner]) !== JSON.stringify(values))
          throw Error('Existing settlement construction differs at ' + owner);
    } else for (const [owner, keys] of Object.entries(saveKeys))
      keys.forEach((key, index) => { if (stage.before[owner][index] !== null) storage.setItem(key, stage.before[owner][index]); });
    const verifyWriteAuthority = candidate => candidate.seed === scope.seed && candidate.generator === scope.generator && candidate.isolated === true;
    const options = { storage: localStorage, indexedDB, verifyWriteAuthority };
    const pending = await withVillagePlacementOwner({ ...options, scope, isolated: true }, async owner => {
      if (detachedJournal) {
        const before = readVillagePlacementSave(storage, scope.seed, saveOptions);
        if (JSON.stringify(before) !== JSON.stringify(stage.before)) throw Error('Exact original settlement before-image differs');
      }
      const prepared = await owner.prepare(placement, { pavingRecord: paving });
      if (prepared.state !== 'prior') throw Error('Reviewed settlement stage could not be prepared: ' + prepared.state);
      if (!detachedJournal) return prepared;
      const slots = new Map(Object.entries(saveKeys).flatMap(([bank, keys]) =>
        keys.map((key, index) => [key, stage.staged[bank][index]])));
      return owner.apply(port => {
        const seen = new Set();
        for (const [key, raw] of detachedJournal.writes) {
          if (seen.has(key) || key === saveKeys.base[0] || key === saveKeys.profile[0] || key === saveKeys.profile[1] ||
              typeof raw !== 'string' || !slots.has(key) || slots.get(key) !== raw)
            throw Error('The detached native write is outside the authenticated prefix');
          seen.add(key);
          port.setItem(key, raw);
        }
        if (JSON.stringify(readVillagePlacementSave(storage, scope.seed, saveOptions)) !== JSON.stringify(detachedJournal.interrupted))
          throw Error('Detached native journal readback differs');
      });
    });
    let result = pending;
    if (detachedJournal) {
      if (pending.state !== 'journal-recoverable') throw Error('Expected a pending native journal: ' + pending.state);
    } else {
      result = await recoverReviewedVillagePlacement({ ...options, ...scope,
        verifyReview: candidate => candidate.scope.site === scope.site && candidate.record === placement });
      if (!result.ok) throw Error('Reviewed settlement native stage could not recover: ' + result.state);
    }
    enableOrdinarySettlementSlot(storage, scope.seed, scope.generator);
    if (!storeOrdinarySettlementLocation(storage, { scope, name, placementSha256: expected[0],
      pavedStageSha256: expected[1], roads: roads.road.map(row => row.at.join(',')) }) ||
      !readOrdinarySettlementIndex(storage, scope.seed, scope.generator)?.sites.some(site => site.scope.site === scope.site && site.name === name))
      throw Error('The canonical ordinary reader refused the reviewed settlement index');
    storage.setItem(SELECTED_SEED_KEY, String(scope.seed));
    setMountainV8Active(localStorage, true);
    return detachedJournal ? { state: result.state, exactBefore: true, writes: detachedJournal.writes.length } : result.ok;
  }, { identity, placement, paving, expected, name, requireExistingBefore, detachedJournal });
}
