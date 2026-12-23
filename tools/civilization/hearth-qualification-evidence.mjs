import { readFile, readdir } from 'node:fs/promises';
import { isDeepStrictEqual } from 'node:util';
import { dirname, resolve } from 'node:path';
import { gunzipSync } from 'node:zlib';

const nativeModes = new Set(['--residential', '--derived-residential', '--selected-houses',
  '--hearth-services', '--selected-hearth-services']);
const sourceChecks = new Set(['materials-and-entrance', 'authored-structural-contract', 'native-entrance-and-clearance',
  'resident-rooms-and-routes', 'guest-rooms-and-routes']);

function reusableOutcome(row) {
  if (row.state === 'native-compatible') return Boolean(row.placement && row.nativeSnapshot);
  if (row.state !== 'exception' || typeof row.reason !== 'string' || !row.reason) return false;
  return sourceChecks.has(row.failedCheck) || row.failedCheck === 'native-roof-alignment' && Boolean(row.roofAlignment?.failure);
}

export async function readReusableHearthEvidence({ paths, directories, builderHead, builderTree, originalFixtureSha256,
  dependencies, allowCompactPack1 }) {
  const filenames = new Set(paths.map(path => resolve(path)));
  for (const directory of directories) {
    const entries = await readdir(directory, { withFileTypes: true });
    for (const entry of entries) if (entry.isFile() && /\.json(?:\.gz)?$/.test(entry.name)) filenames.add(resolve(directory, entry.name));
  }
  const previous = new Map(), conflicts = new Set(), stale = [];
  let reports = 0;
  for (const filename of filenames) {
    const bytes = await readFile(filename);
    const report = JSON.parse(filename.endsWith('.gz') ? gunzipSync(bytes) : bytes);
    if (!nativeModes.has(report.scopeMode) || !Array.isArray(report.results)) continue;
    if (report.builderHead !== builderHead || report.builderTree !== builderTree || report.originalFixtureSha256 !== originalFixtureSha256 ||
        Boolean(report.allowCompactPack1) !== allowCompactPack1 || report.dependencies?.digest !== dependencies.digest) {
      stale.push(filename);
      continue;
    }
    reports++;
    for (const row of report.results.filter(reusableOutcome)) {
      if (conflicts.has(row.canonicalId)) continue;
      const existing = previous.get(row.canonicalId);
      if (existing && !isDeepStrictEqual(existing.row, row)) {
        conflicts.add(row.canonicalId);
        previous.delete(row.canonicalId);
        continue;
      }
      const geometryDirectory = report.geometryDirectory ? resolve(dirname(filename), report.geometryDirectory) :
        filename.replace(/\.gz$/, '') + '.geometry';
      if (existing) existing.directories.push(geometryDirectory);
      else previous.set(row.canonicalId, { row, directories: [geometryDirectory] });
    }
  }
  return { previous, reuse: { reports, versions: previous.size, stale, conflicts: [...conflicts] } };
}
