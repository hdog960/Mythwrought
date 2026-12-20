// Post-run corroboration for the isolated civ-prestige-initial-road-browser launch.
// Read the two Session files from that run only. Never export session or profile contents.
import { readFile, readdir, stat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import assert from 'node:assert/strict';

const [out] = process.argv.slice(2);
assert(out, 'Expected completed disposable trial output');
const launcher = 'tests/civ-prestige-initial-road-browser.mjs';
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const report = await readFile(join(out,'report.json'));
const proof = JSON.parse(report);
assert(proof.ok && proof.originClosed === 'ECONNREFUSED' && proof.cold && proof.saved);
const directory = join(out,'profile/Default/Sessions');
const names = (await readdir(directory)).filter(name=>/^Session_\d+$/.test(name)).sort();
assert.equal(names.length,2);
const sessions = [];
for (const name of names) {
  const path = join(directory,name), info = await stat(path), bytes = await readFile(path);
  const visits = [...new Set(bytes.toString('latin1').match(/http:\/\/127[.]0[.]0[.]1:[0-9]+\/(?:preboot|[?]alpha-preview)/g))];
  sessions.push({name,bytes:bytes.length,sha256:sha(bytes),createdMs:info.birthtimeMs,modifiedMs:info.mtimeMs,visits});
}
const created = async name => (await stat(join(out,name))).birthtimeMs;
const data = {source:'post-run metadata from the two Chromium Session files in this site’s isolated profile',
  reportSha256:sha(report),launcherSha256:sha(await readFile(launcher)),launcherModifiedMs:(await stat(launcher)).mtimeMs,
  frontMs:await created('front.png'),returnMs:await created('returned.png'),reportMs:await created('report.json'),sessions};
process.stdout.write(JSON.stringify(data,null,2)+'\n');
