// Shared schema-1 snapshot logic for the detached native and loopback worlds.
function requireValid(valid, message) {
  if (!valid) throw Error(message);
}

export function openEditableCandidate(fixture, VoxelWorld) {
  const { edits, rotations } = new VoxelWorld(fixture.seed);
  return Object.create(fixture, {
    edits: { value: edits }, rotations: { value: rotations }, biomeCellCount: { value: 0, writable: true },
    get: { value: VoxelWorld.prototype.get }, set: { value: VoxelWorld.prototype.set },
    save: { value: VoxelWorld.prototype.save }
  });
}

export function encodeCandidateEditPayload(identity, world) {
  requireValid(world.seed === identity.seed, 'World Ascension candidate seed changed');
  return JSON.stringify({ identity, world: world.save() });
}

export function replayCandidateEditPayload(raw, identity, fixture, VoxelWorld) {
  const payload = JSON.parse(raw);
  requireValid(JSON.stringify(payload.identity) === JSON.stringify(identity), 'World Ascension candidate source identity changed');
  requireValid(payload.world?.seed === identity.seed && payload.world.schema === 1, 'Invalid World Ascension world/profile pair');
  const saved = payload.world;
  requireValid(Array.isArray(saved.edits) && saved.edits.length <= 300000, 'Invalid World Ascension edit rows');
  const rows = saved.rotations ?? [], rotations = new Map();
  requireValid(Array.isArray(rows) && rows.length <= saved.edits.length, 'Invalid World Ascension rotation rows');
  for (const row of rows) {
    requireValid(Array.isArray(row) && row.length === 4 && row.every(Number.isSafeInteger) &&
      row[3] >= 1 && row[3] <= 3, 'Invalid World Ascension rotation');
    const key = row.slice(0, 3).join(',');
    requireValid(!rotations.has(key), 'Duplicate World Ascension rotation');
    rotations.set(key, row[3]);
  }
  const world = openEditableCandidate(fixture, VoxelWorld), seen = new Set();
  for (const row of saved.edits) {
    requireValid(Array.isArray(row) && row.length === 4 && row.every(Number.isSafeInteger), 'Invalid World Ascension edit');
    const key = row.slice(0, 3).join(',');
    requireValid(!seen.has(key) && world.set(...row, rotations.get(key) ?? 0), 'Duplicate or rejected World Ascension edit');
    seen.add(key);
  }
  requireValid(JSON.stringify(world.save()) === JSON.stringify(saved), 'World Ascension edit replay changed schema-1 bytes');
  return world;
}
