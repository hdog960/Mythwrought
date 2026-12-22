import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { dirname, relative, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';

// Read-only precheck: may an exact, owner-or-caller-pinned intrinsic qualifier report stand in for a repeated run of
// tools/civilization/qualify-original-building-families.mjs? It answers reuse or fresh with every reason in one pass.
// It never issues, signs or implies a receipt, pin or approval, and it never transfers site-scoped proof.
export const qualifierEntry = 'tools/civilization/qualify-original-building-families.mjs';
export const intrinsicEvidenceScope = 'Original Hearths source and runtime compatibility on bounded native support';
const nativeModes = new Set(['--residential', '--derived-residential', '--selected-houses', '--hearth-services',
  '--selected-hearth-services']);
const digest = /^[0-9a-f]{64}$/, commit = /^[0-9a-f]{40}$/;
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const hash = value => sha(JSON.stringify(value));
const note = 'Evidence reuse only: a reuse decision means the intrinsic qualifier need not run again for this exact input. ' +
  'It is not an approval, receipt or pin, and site, Save and recovery proof always stays per site.';

export const runtimeIdentity = () => ({ node: process.version, platform: process.platform, arch: process.arch });

const specifiers = /(?:^|[^\w$.])(?:import|export)\s[^'"`;]*?\sfrom\s*['"]([^'"\n]+)['"]|(?:^|[^\w$.])import\s*['"]([^'"\n]+)['"]|(?:^|[^\w$.])import\(\s*['"]([^'"\n]+)['"]\s*\)/g;

// The one import that a single phase runs: `if (mode === '--reconcile')` in the qualifier, which writes no intrinsic report.
// A native mode leaves this edge out. Every other import stays bound in every mode, and so does this one if it is ever static
// or appears twice.
const phaseImport = { file: qualifierEntry, specifier: './builder-handoff-reconciliation.mjs', phase: '--reconcile' };

/** Files of this checkout reachable from the qualifier entry by static, side-effect or literal dynamic imports. The entry's
 * static imports load before its module hook starts, so its dependency closure never records them. Over-binding is
 * deliberate: an extra bound file can only ask for fresh proof, never permit reuse. Without a native mode nothing is left out. */
export async function harnessClosure(root, entry = qualifierEntry, read = readFile, mode = undefined) {
  const base = resolve(root), seen = new Map(), queue = [resolve(base, entry)];
  while (queue.length) {
    const file = queue.shift();
    const path = relative(base, file).split(sep).join('/');
    if (seen.has(path) || path.startsWith('../') || path === '..') continue;
    let bytes = null;
    try { bytes = await read(file); } catch { /* recorded as missing */ }
    seen.set(path, bytes ? sha(bytes) : null);
    if (!bytes) continue;
    const imports = [...String(bytes).matchAll(specifiers)];
    const phased = nativeModes.has(mode) && mode !== phaseImport.phase && path === phaseImport.file ?
      imports.filter(match => (match[1] ?? match[2] ?? match[3]) === phaseImport.specifier) : [];
    for (const match of imports) {
      if (phased.length === 1 && match === phased[0] && match[3]) continue;
      const spec = match[1] ?? match[2] ?? match[3];
      if (spec.startsWith('./') || spec.startsWith('../')) queue.push(resolve(dirname(file), spec));
    }
  }
  return [...seen].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0);
}

/** The harness one mode binds, and the files it leaves out because only the other phase reaches them. */
export async function modeHarness(root, mode, read = readFile) {
  const cache = new Map(), once = file => cache.get(file) ?? cache.set(file, read(file)).get(file);
  const files = await harnessClosure(root, qualifierEntry, once, mode), bound = new Set(files.map(([path]) => path));
  const excluded = (await harnessClosure(root, qualifierEntry, once)).map(([path]) => path).filter(path => !bound.has(path));
  return { entry: qualifierEntry, mode, files, excluded, digest: hash(files) };
}

/** Excluded files that loaded after all. Any one of them means the exclusion was wrong, so nothing may rest on it. */
export const loadedOutsidePhase = (loaded, excluded) => loaded.map(([path]) => path).filter(path => excluded.includes(path));

async function rehash(root, rows, read) {
  const drift = [];
  for (const [path, pinned] of rows) {
    let current = null;
    try { current = sha(await read(resolve(root, path))); } catch { /* missing counts as drift */ }
    if (current !== pinned) drift.push(path);
  }
  return drift;
}

function validResidentialVariant(base,variant,turns) {
  return /^r1:house:/.test(base?.canonicalId??'') && base.state==='native-compatible' && base.turns===0 && !!base.placement &&
    variant?.state==='native-compatible' && digest.test(variant.nativeSnapshot??'') && variant.turns===turns &&
    variant.canonicalId===base.canonicalId && variant.sourceVersion===base.sourceVersion &&
    !!variant.producer && !!base.producer && hash(variant.producer)===hash(base.producer) && hash(variant.fixtureOverrides??null)===hash(base.fixtureOverrides??null) &&
    hash({...variant.placement,orientations:[0]})===hash(base.placement) && variant.rooms?.length>0 &&
    Array.isArray(variant.nativeAccess?.exteriorWalks) && variant.nativeAccess.exteriorWalks.length>0 &&
    variant.nativeAccess.exteriorWalks.every(w=>w?.frames>0) &&
    variant.placement.orientations?.length===1 && variant.placement.orientations[0]===turns;
}

// Call only on the exact already-authenticated base row. A duplicate turn never enables the queue.
export function certifiedResidentialTurns(base) {
  if(!Array.isArray(base?.residentialTurns))return [];
  return [1,2,3].flatMap(turn=>{
    const matches=base.residentialTurns.filter(row=>row?.turns===turn);
    return matches.length===1&&validResidentialVariant(base,matches[0],turn)?matches:[];
  });
}

function intrinsicReport(report) {
  const rows = report?.dependencies?.files;
  return report && typeof report === 'object' && report.evidenceScope === intrinsicEvidenceScope &&
    nativeModes.has(report.scopeMode) && commit.test(report.builderHead ?? '') && commit.test(report.builderTree ?? '') &&
    digest.test(report.originalFixtureSha256 ?? '') && Array.isArray(report.results) &&
    Array.isArray(rows) && rows.length > 0 && rows.every(row => Array.isArray(row) && row.length === 2 &&
      typeof row[0] === 'string' && digest.test(row[1] ?? '')) && report.dependencies.digest === hash(rows);
}

/**
 * request: { canonicalId, sourceVersion, mode, allowCompactPack1?, placementContractSha256, turns }
 * builder: { head, tree, fixtureSha256, clean } of the frozen Builder checkout as it stands now.
 * approvedBuilderHead: builderHead of the current production approvals packet.
 */
export async function assessIntrinsicReuse({ root, reportBytes, reportSha256, request, builder, approvedBuilderHead,
  runtime = runtimeIdentity(), read = readFile }) {
  const started = performance.now();
  const reasons = [];
  const refuse = (check, reason, detail) => reasons.push({ check, reason, ...(detail !== undefined && { detail }) });
  const work = { closureFilesRehashed: 0, harnessFilesRehashed: 0 };
  const result = (extra = {}) => ({ schema: 'mythwrought.prefab-intrinsic-reuse.v1', decision: reasons.length ? 'fresh' : 'reuse',
    canonicalId: request?.canonicalId ?? null, sourceVersion: request?.sourceVersion ?? null,
    reportSha256: digest.test(reportSha256 ?? '') ? reportSha256 : null, reasons, ...extra,
    avoided: { qualifierRuns: reasons.length ? 0 : 1 }, work: { ...work, milliseconds: Math.round((performance.now() - started) * 100) / 100 }, note });
  const bytes = reportBytes == null ? null : Buffer.from(reportBytes);
  if (!bytes || !digest.test(reportSha256 ?? '') || sha(bytes) !== reportSha256) {
    refuse('record', 'unpinned-or-altered-report');
    return result();
  }
  let report;
  try { report = JSON.parse(bytes[0] === 0x1f && bytes[1] === 0x8b ? gunzipSync(bytes) : bytes); } catch { report = null; }
  if (!intrinsicReport(report)) {
    refuse('record', 'foreign-record');
    return result();
  }
  // Exact frozen Builder inputs.
  if (report.builderHead !== builder?.head || report.builderTree !== builder?.tree) refuse('builder', 'builder-changed');
  if (report.originalFixtureSha256 !== builder?.fixtureSha256) refuse('builder', 'fixture-changed');
  if (builder?.clean !== true) refuse('builder', 'builder-worktree-modified');
  if (report.builderHead !== approvedBuilderHead) refuse('builder', 'builder-not-current-pin');
  // Same qualification mode and options.
  if (report.scopeMode !== request?.mode || Boolean(report.allowCompactPack1) !== Boolean(request?.allowCompactPack1))
    refuse('scope', 'mode-changed');
  // Runtime dependency closure recorded by the run, rehashed in this checkout.
  work.closureFilesRehashed = report.dependencies.files.length;
  const drift = await rehash(root, report.dependencies.files, read);
  if (drift.length) refuse('dependencies', 'dependency-drift', drift);
  // Harness (entry and its imports, outside the recorded closure). A report without a mode predates the phase rule and is
  // held to every import, as it always was.
  const harness = report.harness;
  if (!harness || harness.entry !== qualifierEntry || !Array.isArray(harness.files) || harness.digest !== hash(harness.files) ||
      harness.mode !== undefined && (harness.mode !== report.scopeMode || !Array.isArray(harness.excluded)))
    refuse('harness', 'missing-harness-provenance');
  else {
    const { files: current, excluded } = await modeHarness(root, harness.mode, read);
    const loaded = loadedOutsidePhase(report.dependencies.files, [...excluded, ...harness.excluded ?? []]);
    if (loaded.length) refuse('harness', 'excluded-phase-loaded', loaded);
    work.harnessFilesRehashed = current.length;
    const recorded = new Map(harness.files), now = new Map(current);
    const changed = [...new Set([...recorded.keys(), ...now.keys()])].sort()
      .filter(path => recorded.get(path) !== now.get(path) || recorded.get(path) === null);
    if (changed.length) refuse('harness', 'harness-drift', changed);
  }
  if (!report.runtime || typeof report.runtime.node !== 'string') refuse('runtime', 'missing-runtime-provenance');
  else if (['node', 'platform', 'arch'].some(field => report.runtime[field] !== runtime?.[field]))
    refuse('runtime', 'runtime-changed', { recorded: report.runtime, current: runtime });
  // Exact original row, contract and orientation.
  const rows = report.results.filter(row => row?.canonicalId === request?.canonicalId && row?.sourceVersion === request?.sourceVersion);
  const distinct = new Set(rows.map(row => JSON.stringify(row)));
  let row = null, baseRow;
  if (!rows.length) refuse('subject', 'no-exact-row');
  else if (distinct.size > 1) refuse('subject', 'ambiguous-row');
  else {
    row = rows[0];
    if (request.mode==='--selected-houses' && [1,2,3].includes(request.turns) && row.residentialTurns!==undefined) {
      const base=row, turnRows=base.residentialTurns;
      const matching=Array.isArray(turnRows)?turnRows.filter(item=>item.turns===request.turns):[];
      if (matching.length!==1) refuse('subject','missing-or-ambiguous-residential-turn');
      else {
        const [variant]=matching;
        if (!validResidentialVariant(base,variant,request.turns)) refuse('subject','unproven-residential-turn');
        else {row=variant; baseRow=base;}
      }
    }
    if (row.state !== 'native-compatible' || !row.placement || !row.nativeSnapshot) refuse('subject', 'not-passed', row.failedCheck ?? row.state);
    if (!digest.test(request?.placementContractSha256 ?? '')) refuse('contract', 'missing-requested-contract');
    else if (hash(row.placement) !== request.placementContractSha256) refuse('contract', 'contract-changed');
    if (!Number.isInteger(request?.turns)) refuse('contract', 'missing-requested-orientation');
    else if (row.turns !== request.turns) refuse('contract', 'orientation-changed', { recorded: row.turns, requested: request.turns });
  }
  const intrinsic = row && { nativeSnapshot: row.nativeSnapshot ?? null, placementContractSha256: row.placement ? hash(row.placement) : null,
    turns: row.turns ?? null, closureDigest: report.dependencies.digest, builderHead: report.builderHead };
  return result({ closureUnchanged: drift.length === 0, intrinsic, ...(reasons.length ? {} : {row,...(baseRow&&{baseRow})}) });
}

const siteFields = ['site', 'seed', 'generator', 'classification', 'biome', 'turns', 'baselineSha256', 'runtimeDependenciesSha256',
  'placementSha256', 'pavingSha256', 'placementAuthority', 'servicePath', 'prestigePlanSha256', 'prestigeBeforeSha256'];
const subjectFields = ['canonicalId', 'sourceVersion', 'role', 'placementContractSha256', 'prefabDependenciesSha256'];

/** Ground, access, protection, installed play, Save and recovery are site proof. They never transfer: a distinct site,
 * pose, plan, before-image or runtime needs every check fresh, and the identical scope is the same site (never a second). */
export function assessSiteEvidenceReuse({ prior, requested }) {
  const checks = [...(prior?.checks ?? [])];
  if (subjectFields.some(field => prior?.subject?.[field] !== requested?.subject?.[field]))
    return { decision: 'fresh', reasons: ['different-subject'], fresh: checks, countsAsNewSite: false };
  const a = prior?.scope, b = requested?.scope;
  const changed = siteFields.filter(field => a?.[field] !== b?.[field]);
  if (!Array.isArray(a?.origin) || !Array.isArray(b?.origin) || a.origin.length !== 3 ||
      a.origin.some((value, axis) => value !== b.origin[axis])) changed.push('origin');
  if (changed.length) return { decision: 'fresh', reasons: changed.map(field => 'changed:' + field), fresh: checks,
    countsAsNewSite: changed.includes('site') };
  return { decision: 'same-site', reasons: [], fresh: [], countsAsNewSite: false,
    note: 'Identical site scope: the existing site receipt is the proof; it is never counted as another independent site.' };
}

export async function builderIdentity(builderPath) {
  const git = (...args) => execFileSync('git', ['-C', builderPath, ...args], { encoding: 'utf8' }).trim();
  const fixture = await readFile(resolve(builderPath, 'docs/building-pool/unified/qualification/fixture-placement-candidates.json'));
  return { head: git('rev-parse', 'HEAD'), tree: git('rev-parse', 'HEAD^{tree}'), fixtureSha256: sha(fixture),
    clean: git('status', '--porcelain', '--untracked-files=no') === '' };
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const [builderPath, reportPath, ...rest] = process.argv.slice(2);
  const option = name => rest.find(arg => arg.startsWith('--' + name + '='))?.slice(name.length + 3);
  const pin = option('pin'), canonicalId = option('source'), contractPath = option('contract');
  if (!builderPath || !reportPath || !pin || !canonicalId || !contractPath)
    throw Error('Usage: node tools/civilization/prefab-intrinsic-reuse.mjs BUILDER REPORT.json --pin=SHA256 --source=ID ' +
      '--source-version=SHA256 --contract=PLACEMENT.json --turns=N [--mode=--selected-hearth-services] [--compact-pack1]');
  const root = process.cwd();
  const approvals = JSON.parse(gunzipSync(await readFile(resolve(root, 'assets/civilization/ordinary-desert-production/production-approvals.json.gz'))));
  const contract = JSON.parse(await readFile(contractPath));
  const decision = await assessIntrinsicReuse({ root, reportBytes: await readFile(reportPath), reportSha256: pin,
    request: { canonicalId, sourceVersion: option('source-version'), mode: option('mode') ?? '--selected-hearth-services',
      allowCompactPack1: rest.includes('--compact-pack1'), placementContractSha256: hash(contract), turns: Number(option('turns')) },
    builder: await builderIdentity(builderPath), approvedBuilderHead: approvals.builderHead });
  const { row, ...summary } = decision;
  process.stdout.write(JSON.stringify(summary, null, 2) + '\n');
}
