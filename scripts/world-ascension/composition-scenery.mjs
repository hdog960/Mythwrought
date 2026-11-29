// Preserve released placements and add only compatible candidate geometry.
export function mergeWildsScenery(seed, original, additions, describe) {
  const merged = [...original], added = [];
  if (!additions.length || merged.length >= 27) return { layout: merged, added };
  const occupied = original.map(row => describe(seed, row));
  for (const row of additions) {
    const candidate = describe(seed, row);
    if (occupied.some(other => other.anchor.join(',') === candidate.anchor.join(',') ||
        candidate.min.every((value, axis) => value < other.max[axis] && candidate.max[axis] > other.min[axis]))) continue;
    added.push(candidate.instanceKey);
    occupied.push(candidate);
    merged.push(row);
    if (merged.length === 27) break;
  }
  return { layout: merged, added };
}
