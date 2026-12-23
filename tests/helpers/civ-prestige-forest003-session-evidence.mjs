// Post-run corroboration for the isolated civ-prestige-initial-road-browser launch.
// Reopen only the closed profile's Session and History files. Never export their contents.
import {checkColdCustody,readSessions,readDocumentHistory} from './civ-prestige-cold-custody-forest003.mjs';
import { readFile, stat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import assert from 'node:assert/strict';

const [out] = process.argv.slice(2);
assert(out, 'Expected completed disposable trial output');
const launcher = 'tests/civ-prestige-forest003-optical-browser.mjs';
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const report = await readFile(join(out,'report.json'));
const proof = JSON.parse(report);
assert(proof.ok && proof.originClosed === 'ECONNREFUSED' && proof.cold && proof.saved);
const profile = join(out,'profile');
const sessions = await readSessions(profile);
const documentHistory = await readDocumentHistory(profile,proof.browserCustody);
const created = async name => (await stat(join(out,name))).birthtimeMs;
const data = {documentHistory,source:'post-run metadata from the two Chromium Session files in this site’s isolated profile',
  reportSha256:sha(report),launcherSha256:sha(await readFile(launcher)),launcherModifiedMs:(await stat(launcher)).mtimeMs,
  frontMs:await created('front.png'),returnMs:await created('returned.png'),reportMs:await created('report.json'),sessions};
checkColdCustody(proof.browserCustody,data);
process.stdout.write(JSON.stringify(data,null,2)+'\n');
