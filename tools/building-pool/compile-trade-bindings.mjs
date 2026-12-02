import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';

export function gitBlob(bytes) {
  return createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex');
}

export async function compileTradeBindings(root, jobs, pins, validateBlueprint) {
  const rows = [];
  const pending = [];
  const exceptions = [];
  for (const [sourcePath, targets] of jobs) {
    const url = new URL(sourcePath, root);
    const sourceBlob = gitBlob(await readFile(url));
    const pin = pins.get(sourcePath);
    if (pin.blob !== sourceBlob) throw new Error(`Source pin differs at ${sourcePath}`);
    const producers = await import(url);
    const targetsById = new Map(targets.map(target => [target.id, target]));
    const candidates = new Map();
    for (const [sourceExport, producer] of Object.entries(producers)) {
      const array = Array.isArray(producer);
      const object = Boolean(producer?.id && producer?.voxels);
      if (array && !producer[0]?.voxels) continue;
      if (!array && !object && (typeof producer !== 'function' || producer.length !== 0 ||
          !/^(get|build|create|all)/.test(sourceExport) ||
          /audit|history|preview|evidence|route|handoff|shape|gallery|derivative/i.test(sourceExport))) continue;
      let result;
      try { result = array || object ? producer : producer(); }
      catch (error) { exceptions.push([sourcePath, sourceExport, error.message]); continue; }
      for (const blueprint of Array.isArray(result) ? result : [result]) {
        const target = targetsById.get(blueprint?.id);
        if (!target || !blueprint.voxels || !blueprint.extents ||
            (target.sourceChoice && target.sourceChoice !== sourceExport) ||
            (target.expectedCells !== undefined && target.expectedCells !== blueprint.voxels.length) ||
            (target.title && target.title !== blueprint.title)) continue;
        try { validateBlueprint(blueprint); }
        catch (error) { exceptions.push([sourcePath, sourceExport, blueprint.id, error.message]); continue; }
        const version = createHash('sha256').update(JSON.stringify(blueprint)).digest('hex');
        if (!candidates.has(blueprint.id)) candidates.set(blueprint.id, new Map());
        const versions = candidates.get(blueprint.id);
        if (versions.has(version)) continue;
        versions.set(version, {
          slot: target.slot, canonicalId: blueprint.id, sourcePath, sourceBlob, sourceRef: pin.ref,
          sourceExport, sourceSelection: object ? 'object' : array ? 'array' : 'cohort',
          version, title: blueprint.title ?? blueprint.name ?? null,
          dimensions: [blueprint.extents.x, blueprint.extents.y, blueprint.extents.z],
          placements: blueprint.voxels.length, rooms: blueprint.rooms.length, navigation: blueprint.circulation.length,
          ...target.predecessor,
          ...(target.witness ? { sourceWitness: { path: target.witness, blob: pins.get(target.witness).blob } } : {}),
        });
      }
    }
    for (const target of targets) {
      const options = [...(candidates.get(target.id)?.values() ?? [])];
      if (options.length === 1) rows.push(options[0]);
      else pending.push({ ...target, candidates: options });
    }
  }
  return { rows, pending, exceptions };
}
