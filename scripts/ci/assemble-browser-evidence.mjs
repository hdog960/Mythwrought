import { constants } from 'node:fs';
import { copyFile, mkdir, readdir } from 'node:fs/promises';
import { dirname, join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';

const suitesByMode = {
  full: ['native', 'landscape', 'staged'],
  isolated: ['native', 'landscape'],
};

async function listArchivedFiles(directory) {
  const files = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await listArchivedFiles(path));
    else if (entry.isFile()) files.push(path);
    else throw Error('Unexpected browser evidence file type: ' + path);
  }
  return files;
}

export async function assembleBrowserEvidence(source, destination, { mode, attempt, complete }) {
  if (!/^[1-9][0-9]*$/.test(attempt)) throw Error('Expected the exact workflow attempt');
  const suites = Object.hasOwn(suitesByMode, mode) ? suitesByMode[mode] : null;
  if (complete && !suites) throw Error('Expected a full or isolated browser scope');
  const prefix = 'mythwrought-browser-parts-' + attempt + '-';
  const byPath = new Map();
  const missing = [];
  for (const suite of suites ?? suitesByMode.full) {
    const directory = join(source, prefix + suite);
    const files = await listArchivedFiles(directory).catch(error => {
      if (error.code === 'ENOENT') return [];
      throw error;
    });
    if (files.length === 0) missing.push(suite);
    for (const file of files) {
      const path = relative(directory, file);
      if (byPath.has(path)) throw Error('Overlapping browser evidence path: ' + path);
      byPath.set(path, file);
    }
  }
  for (const [path, archived] of byPath) {
    const target = join(destination, path);
    await mkdir(dirname(target), { recursive: true });
    await copyFile(archived, target, constants.COPYFILE_EXCL);
  }
  if (complete && missing.length) throw Error('Missing browser evidence: ' + missing.join(', '));
  return { files: byPath.size, missing };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const [source, destination, mode, attempt, completeness, ...extra] = process.argv.slice(2);
  if (!source || !destination || !['required', 'partial'].includes(completeness) || extra.length)
    throw Error('Pass SOURCE DESTINATION MODE ATTEMPT and required or partial.');
  console.log(await assembleBrowserEvidence(source, destination, { mode, attempt, complete: completeness === 'required' }));
}
