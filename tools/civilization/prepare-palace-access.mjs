// One detached native candidate. Reuse only a pristine before-image from an ordinary settlement.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { gunzipSync } from 'node:zlib';
import { pins } from '../../assets/civilization/ordinary-desert-production/catalog-pins.mjs';
import { allowsNewAlphaBuilding } from '../../src/civilization/alpha-building-scope.mjs';
import { originalInstitutionPlacement } from '../../src/civilization/original-institution.mjs';
import { consecutiveVillageRoadStages, openVillagePlacementStage, villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';
import { isSettlementSizeEligible } from '../../src/civilization/settlement-catalog-offer.mjs';
import { openPinnedBuilderSources, readPinnedBlueprint } from './pinned-builder-sources.mjs';
import { validateSchoolPublicApproach } from './school-public-approach-course.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 32 << 20 }).trim();
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const donors = {
  desert: ['24/pixel-desert-medium-civic02', '25/desert-medium-watchtower'],
  temperate: ['24/pixel-temperate-medium-02-school', '24/pixel-town-temperate-large-02'],
  'enchanted-forest': ['24/pixel-forest-medium-civic03', '24/pixel-enchanted-forest-large-02-library'],
  mountain: ['24/pixel-mountain-medium-civic04', '24/pixel-mountain-large-01-library'],
  snow: ['24/pixel-snow-small-civic04', '24/pixel-snow-large-02-library'],
};

export function originalSiteFolder(biome, size) {
  const stem = donors[biome][Number(size === 'large')];
  return join(root, 'docs/developer-checkpoints/evidence/2026-12-' + stem + '-job-ready');
}

export function checkPalaceIntake(canonicalId, sourceVersion, existingPacket) {
  assert(allowsNewAlphaBuilding({ canonicalId, sourceVersion }), 'Outside exact Alpha scope');
  const approvals = gunzipSync(readFileSync(join(root, 'assets/civilization/ordinary-desert-production/production-approvals.json.gz')));
  const { builderHead, admissions } = JSON.parse(approvals);
  assert.equal(sha(approvals), pins.expectedApprovalSha256);
  assert.equal(builderHead, pins.expectedBuilderHead);
  assert(!admissions.some(a => a.canonicalId === canonicalId || a.sourceVersion === sourceVersion), 'Already admitted');
  // Conservatively reject a match even when an older receipt has a different schema.
  const receipts = git('ls-files', '-z', '--', 'docs/developer-checkpoints/evidence').split('\0')
    .filter(p => /(receipt|verified|handoff|pool|job-ready|worker-free).*\.json$/i.test(basename(p)));
  assert(receipts.length > 0, 'Missing tracked receipt history');
  for (const path of receipts) {
    const bytes = readFileSync(join(root, path));
    // A second audit of a tracked packet may encounter the identical receipt itself.
    // New lot selection never supplies a packet and always rejects prior receipts.
    if (existingPacket && resolve(root, path) === resolve(existingPacket, 'job-ready-receipt.json')) continue;
    assert(!bytes.includes(canonicalId) && !bytes.includes(sourceVersion), 'Prior evidence in ' + path);
  }
  return { approvedCount: admissions.length, approvalsSha256: sha(approvals), trackedReceiptsChecked: receipts.length,
    alphaScopeSha256: sha(readFileSync(join(root, 'assets/civilization/alpha-1515-scope.mjs'))) };
}

export function verifyPalaceNative(native, { placement, paving }, blueprint, contract, scope) {
  const { classification } = native.site;
  assert(native.saveUnchanged === true && native.productionQualified === false && native.results.length === 1);
  const [{ state, canonicalId, sourceVersion, accepted }] = native.results;
  assert.equal(state, 'native-placement');
  assert.deepEqual([canonicalId, sourceVersion, accepted.turns], [blueprint.id, contract.sourceVersion, 0]);
  assert(consecutiveVillageRoadStages(placement, paving, scope));
  assert.deepEqual([sha(placement), sha(paving)], [accepted.stageSha256, accepted.pavedStageSha256]);
  const placed = openVillagePlacementStage(placement, scope).stage, paved = openVillagePlacementStage(paving, scope).stage;
  const plot = { canonicalId, sourceVersion, origin: accepted.origin, turns: 0 };
  assert.deepEqual(placed.plots, [plot]);
  assert.deepEqual(paved.plots, [plot]);
  // This stock validator checks the physical public course and its road, independent of occupation.
  validateSchoolPublicApproach(accepted.publicApproachCourse, { scope, plot, contract, placement, paving,
    placed, paved, entrance: accepted.mountedEntrances[0], classification });
  const { rooms } = accepted.interiors;
  assert.deepEqual(rooms.map(r => r.kind), blueprint.spaces.map(s => s.kind));
  assert(rooms.length && rooms.every(r => r.forward > 0 && r.reverse > 0));
  return plot;
}

async function prepare() {
  const start = performance.now();
  const { positionals: args, values } = parseArgs({ allowPositionals: true, options: {
    'terrain-center': { type: 'string' }, 'terrain-reach': { type: 'string' },
  } });
  const [builder, biome, size, destination] = args;
  assert(args.length === 4 && Object.hasOwn(donors, biome) && ['small', 'medium', 'large'].includes(size),
    'BUILDER BIOME SIZE FRESH_OUTPUT_DIR [--terrain-center=X,Z] [--terrain-reach=40]');
  const canonicalId = 'r4:castle-palace:' + biome + ':' + size + ':01';
  const classification = size === 'large' ? 'town' : 'village';
  assert(isSettlementSizeEligible(classification, size));
  const frozen = await openPinnedBuilderSources(builder);
  const source = frozen.sources.get(canonicalId), sourceVersion = source.version;
  const checks = checkPalaceIntake(canonicalId, sourceVersion);
  const stem = donors[biome][Number(size === 'large')];
  const donor = originalSiteFolder(biome, size);
  const { site, seed, generator, terrainCenter } = JSON.parse(readFileSync(join(donor, 'native.json')));
  const scope = { site: site.id, seed, generator }, region = site.id.split(':').slice(-2).join(',');
  const stage = join(donor, 'pair.json'), donorBytes = readFileSync(stage);
  const { placement, paving } = JSON.parse(donorBytes);
  assert.deepEqual([site.biome, site.classification, generator], [biome, classification, 'mythwrought-world-ascension-v120']);
  assert.deepEqual(villagePlacementStageScope(placement), scope);
  assert(consecutiveVillageRoadStages(placement, paving, scope));
  const { before } = openVillagePlacementStage(placement, scope).stage;
  assert.deepEqual(JSON.parse(before.base[0]).edits, []);
  assert(Object.entries(before).every(([k, bank]) => ['base', 'profile'].includes(k) || bank.every(v => v === null)));
  const center = values['terrain-center'] ?? terrainCenter.join(',');
  const reach = Number(values['terrain-reach'] ?? (stem === '25/desert-medium-watchtower' ? 76 : 40));
  assert(/^-?\d+,-?\d+$/.test(center) && Number.isInteger(reach) && reach >= 32 && reach <= 192);

  const out = resolve(destination), output = join(out, 'native.json');
  mkdirSync(out);
  const { blueprint } = await readPinnedBlueprint(frozen.inherited, source, out);
  assert.deepEqual([blueprint.id, blueprint.type, blueprint.biome, blueprint.size, blueprint.variant],
    [canonicalId, 'castle-palace', biome, size, 1]);
  const { createPlacementContract } = await import(pathToFileURL(resolve(builder, 'src/building-pool/unified/placement.mjs')));
  const contract = createPlacementContract({ ...originalInstitutionPlacement(blueprint, sourceVersion).placement, orientations: [0] });
  const sourceFile = join(out, sourceVersion + '.json');
  assert.equal(sha(readFileSync(sourceFile)), sourceVersion);
  const lotStart = performance.now();
  execFileSync(process.execPath, [join(root, 'tools/civilization/audit-original-city-service-terrain.mjs'),
    resolve(builder), output, String(seed), generator, region, canonicalId, '--' + classification + '-institution-probe',
    '--terrain-reach=' + reach, '--terrain-center=' + center, '--source-stage=' + stage, '--capture-public-approach-course',
    '--turn=0', '--geometry-directory=' + out], { timeout: 90_000, killSignal: 'SIGKILL', stdio: 'inherit' });
  const lotMilliseconds = Math.round(performance.now() - lotStart);
  const nativeBytes = readFileSync(output), native = JSON.parse(nativeBytes);
  assert.deepEqual([native.builderHead, native.builderTree, native.site, native.seed, native.generator],
    [frozen.builderHead, frozen.builderTree, site, seed, generator]);
  assert.equal(native.sourcePlacementStage.archiveSha256, sha(donorBytes));
  assert(native.results[0].accepted?.pavedStageSha256, 'No accepted paved lot');
  const companion = output + '.' + canonicalId.replaceAll(':', '-') + '.institution.json';
  const pairBytes = readFileSync(companion);
  const plot = verifyPalaceNative(native, JSON.parse(pairBytes), blueprint, contract, scope);
  renameSync(companion, join(out, 'pair.json'));
  renameSync(sourceFile, join(out, 'source.json'));
  const run = { schema: 'mythwrought.palace-native-access.v1', nativeOnly: true, admitted: false,
    head: git('rev-parse', 'HEAD'), builderHead: frozen.builderHead, builderTree: frozen.builderTree, ...checks,
    scope, biome, classification, plot, donor: stem, donorPairSha256: sha(donorBytes), terrainCenter: native.terrainCenter,
    terrainReach: reach, sourceSha256: sourceVersion, contractSha256: sha(JSON.stringify(contract)),
    nativeSha256: sha(nativeBytes), pairSha256: sha(pairBytes), lotMilliseconds, elapsedMilliseconds: Math.round(performance.now() - start) };
  writeFileSync(join(out, 'run.json'), JSON.stringify(run, null, 2) + '\n', { flag: 'wx' });
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) await prepare();
