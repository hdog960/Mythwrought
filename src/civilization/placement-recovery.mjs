const ownerSizes = Object.freeze({ base: 3, profile: 2, pack2: 3, manual14: 2, pack5: 3, pack3: 2 });
const ownersWithoutPack3 = Object.keys(ownerSizes).filter(owner => owner !== 'pack3');
const allOwners = Object.keys(ownerSizes);
const constructionOwners = ['pack2', 'manual14', 'pack5', 'pack3'];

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

// Classify only known byte layouts from an exact before and fully verified
// staged snapshot. Callers retain the canonical save owners for any recovery.
export function classifyVillagePlacementRecovery(before, staged, observed) {
  const owners = before && Object.hasOwn(before, 'pack3') ? allOwners : ownersWithoutPack3;
  if (![before, staged, observed].every(snapshot => validSnapshot(snapshot, owners)) ||
      !sameBytes(before.profile, staged.profile) || sameBytes(before.base, staged.base) ||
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
  if (Object.values(ownerStates).includes('unknown')) state = 'unknown-bytes';
  else if (owners.every(owner => sameBytes(observed[owner], before[owner]))) state = 'prior';
  else if (owners.every(owner => sameBytes(observed[owner], staged[owner]))) state = 'staged';
  else if (ownerStates.base === 'staged-journal' &&
      owners.slice(1).every(owner => sameBytes(observed[owner], staged[owner]))) state = 'journal-recoverable';
  else state = 'partial';
  return { state, ownerStates };
}
