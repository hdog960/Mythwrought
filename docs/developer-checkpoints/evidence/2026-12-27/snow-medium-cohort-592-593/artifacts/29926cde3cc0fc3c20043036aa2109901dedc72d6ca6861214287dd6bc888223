const ownerSizes = Object.freeze({ base: 3, profile: 2, pack2: 3, manual14: 2, pack5: 3, pack3: 2, constructionFence: 1 });
const allLegacyOwners = Object.keys(ownerSizes).filter(owner => owner !== 'constructionFence');
const ownersWithoutPack3 = allLegacyOwners.filter(owner => owner !== 'pack3');
const constructionOwners = ['pack2', 'manual14', 'pack5', 'pack3'];

export function fencedVillageWriteOrder(image) {
  return ['constructionFence', 'manual14', 'pack5', ...(Object.hasOwn(image, 'pack3') ? ['pack3'] : []), 'pack2', 'base'];
}

function validSnapshot(snapshot, owners) {
  return snapshot && typeof snapshot === 'object' &&
    Object.keys(snapshot).length === owners.length &&
    owners.every(owner => Object.hasOwn(snapshot, owner) && Array.isArray(snapshot[owner]) &&
      snapshot[owner].length === ownerSizes[owner] &&
      Array.from(snapshot[owner]).every(bytes => bytes === null || typeof bytes === 'string'));
}

const sameBytes = (a, b) => a.every((bytes, index) => bytes === b[index]);

function matchesInterruptedWrite(before, staged, observed) {
  // The native writers commit from the last slot to the first, leaving the
  // primary until after the previous-good copy and, where present, journal.
  for (let pending = 1; pending < observed.length; pending++) {
    if (observed.every((bytes, index) => bytes === (index < pending ? before : staged)[index])) return true;
  }
  return false;
}

function matchesFencedWritePrefix(before, staged, observed) {
  let remainsPrior = false;
  for (const owner of fencedVillageWriteOrder(before)) {
    for (let index = before[owner].length - 1; index >= 0; index--) {
      const from = before[owner][index], to = staged[owner][index], actual = observed[owner][index];
      if (from === to) {
        if (actual !== from) return false;
      } else if (actual === from) remainsPrior = true;
      else if (actual !== to || remainsPrior) return false;
    }
  }
  return true;
}

// Classify only known byte layouts from an exact before and fully verified
// staged snapshot. Callers retain the canonical save owners for any recovery.
export function classifyVillagePlacementRecovery(before, staged, observed) {
  const fenced = before && Object.hasOwn(before, 'constructionFence');
  const legacyOwners = before && Object.hasOwn(before, 'pack3') ? allLegacyOwners : ownersWithoutPack3;
  const owners = fenced ? [...legacyOwners, 'constructionFence'] : legacyOwners;
  if (![before, staged, observed].every(snapshot => validSnapshot(snapshot, owners)) ||
      !sameBytes(before.profile, staged.profile) || (!fenced && sameBytes(before.base, staged.base)) ||
      staged.base[0] === null || staged.base[1] === null) {
    return { state: 'invalid-snapshot' };
  }

  const ownerStates = Object.fromEntries(owners.map(owner => [
    owner,
    sameBytes(observed[owner], before[owner]) ? 'prior' :
      sameBytes(observed[owner], staged[owner]) ? 'staged' : 'unknown',
  ]));
  if (ownerStates.base === 'unknown' && observed.base[0] === before.base[0] &&
      observed.base[2] === staged.base[2]) {
    // The base writer saves previous-good bytes, the journal, then the primary.
    if (observed.base[1] === staged.base[1]) ownerStates.base = 'staged-journal';
    else if (observed.base[1] === before.base[1]) ownerStates.base = 'staged-backup';
  }
  for (const owner of constructionOwners) {
    if (ownerStates[owner] === 'unknown' && matchesInterruptedWrite(before[owner], staged[owner], observed[owner]))
      ownerStates[owner] = 'staged-prefix';
  }

  let state;
  if (Object.values(ownerStates).includes('unknown') || fenced && !matchesFencedWritePrefix(before, staged, observed)) state = 'unknown-bytes';
  else if (owners.every(owner => sameBytes(observed[owner], before[owner]))) state = 'prior';
  else if (owners.every(owner => sameBytes(observed[owner], staged[owner]))) state = 'staged';
  else if (ownerStates.base === 'staged-journal' &&
      owners.slice(1).every(owner => sameBytes(observed[owner], staged[owner]))) state = 'journal-recoverable';
  else state = 'partial';
  return { state, ownerStates };
}
