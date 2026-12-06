import { execFileSync } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, posix, resolve } from 'node:path';

const pins = {
  sands: ['51f2c39cad4e5e61661d774dd33fc1fc5cd6bc54', ['src/manual-biomes/forgotten-sands-restored-ground.mjs']],
  frostbound: ['9546093f7681f1dafc960318e369d0b9af0b43e2', ['src/frostbound/s4-silverwood-barrens.mjs']],
  wilds: ['8f21be228ce21c210cc7151956ed72284363fc17', ['src/manual-biomes/enchanted-wilds-family-source.mjs']],
  peaks: ['e6ef54b62b1b41aae1a6f443e22633a295ca3019', ['src/manual-biomes/shattered-peaks-strata.mjs']],
  underworld: ['64af010997bd71fa48702890944b24b088483fa7', ['src/living-underworld/ordinary-surface-entrance.mjs']]
};

const localImport = /(?:\bfrom\s*|\bimport\s*\(?\s*)(['"])(\.{1,2}\/[^'"\n]+)\1/g;
for (const [region, [revision, entryPoints]] of Object.entries(pins)) {
  const pending = new Set(entryPoints), written = new Set();
  const directory = resolve('src/world-ascension/regional-sources', region);
  for (const file of pending) {
    pending.delete(file);
    if (written.has(file)) continue;
    if (!file.startsWith('src/') || !file.endsWith('.mjs')) throw Error('Unexpected regional source path ' + file);
    const source = execFileSync('git', ['show', `${revision}:${file}`], { encoding: 'utf8' });
    for (const [, , specifier] of source.matchAll(localImport)) {
      pending.add(posix.normalize(posix.join(posix.dirname(file), specifier)));
    }
    const output = resolve(directory, file);
    await mkdir(dirname(output), { recursive: true });
    await writeFile(output, source);
    written.add(file);
  }
  console.log(region, revision, written.size);
}
