import { execFileSync } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { readFile, writeFile, rename, rm } from 'node:fs/promises';
import { isAbsolute, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { PACK3_RUNTIME_CHUNK_VERTEX_LIMIT, PACK3_RUNTIME_LIMIT } from '../../src/builder-assets/pack3-runtime.mjs';
import { alphaBuildingDisposition } from '../../src/civilization/alpha-building-scope.mjs';
import { assessOriginalProductionIntake } from './production-qualification-receipts.mjs';
import { harnessClosure, runtimeIdentity } from './prefab-intrinsic-reuse.mjs';
import { createFileJournal, runBatchDryRun } from './prestige-batch-queue.mjs';

// Dry-run batch over real candidates with the repository's own signals. Read-only: it reads the production approvals,
// pinned intrinsic qualifier reports and pinned executed gate evidence, runs an optional caller-supplied site preflight,
// and asks the guarded intake boundary for its verdict. It writes only its own journal and report.
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const intrinsicScope = 'Original Hearths source and runtime compatibility on bounded native support';

export async function openBatchStages({ root, siteHarness }) {
  const at = path => isAbsolute(path) ? path : resolve(root, path);
  const approvalFile = resolve(root, 'assets/civilization/ordinary-desert-production/production-approvals.json.gz');
  const approvalBytes = await readFile(approvalFile);
  const approvals = JSON.parse(gunzipSync(approvalBytes));
  const admitted = new Map(approvals.admissions.map(row => [row.canonicalId, row]));
  const pinned = async (path, expected) => {
    const bytes = await readFile(at(path)).catch(() => null);
    return bytes && sha(bytes) === expected ? bytes : null;
  };
  // One compressed report commonly describes a whole family. Index it once
  // per invocation, keyed on both the pinned bytes and the path. Retain only
  // the fields actually consumed by these gates.
  const reports = new Map();
  const rows = new Map();
  const rowKey = (id, version) => JSON.stringify([id, version]);
  async function readReport(ref) {
    const bytes = await pinned(ref.report, ref.sha256);
    if (!bytes) return null;
    const report = JSON.parse(bytes[0] === 0x1f && bytes[1] === 0x8b ? gunzipSync(bytes) : bytes);
    const index = new Map();
    if (report?.evidenceScope !== intrinsicScope) return index;
    for (const r of report.results) {
      const key = rowKey(r.canonicalId, r.sourceVersion);
      if (index.has(key)) { index.set(key, { state:'ambiguous' }); continue; }
      const { state, failedCheck, reason, roofAlignment, placement } = r;
      index.set(key, { state, failedCheck, reason, roofAlignment, placement });
    }
    return index;
  }
  async function intrinsicRow(c) {
    const candidateKey = JSON.stringify([c.canonicalId,c.sourceVersion,c.intrinsic]);
    if (rows.has(candidateKey)) return rows.get(candidateKey);
    let row = null;
    if (c.intrinsic) {
      const key = JSON.stringify([at(c.intrinsic.report),c.intrinsic.sha256]);
      if (!reports.has(key)) reports.set(key,readReport(c.intrinsic));
      const index = await reports.get(key);
      row = index ? index.get(rowKey(c.canonicalId,c.sourceVersion)) : { state:'unpinned' };
    }
    rows.set(candidateKey, row);
    return row;
  }
  const cheap = [
    { name: 'alpha-scope', version: '1', run: c => alphaBuildingDisposition(c.canonicalId, c.sourceVersion) === 'alpha' ? { verdict: 'pass' } :
      { verdict: 'skip', reason: 'outside-alpha-scope' } },
    { name: 'admitted', version: '1', run: c => {
      const row = admitted.get(c.canonicalId);
      if (!row) return { verdict: 'pass' };
      if (row.sourceVersion !== c.sourceVersion) return { verdict: 'skip', reason: 'other-version-admitted' };
      return c.control ? { verdict: 'pass', reason: 'control-existing' } : { verdict: 'skip', reason: 'already-admitted' };
    } },
    { name: 'intrinsic-evidence', version: '2', run: async c => {
      const row = await intrinsicRow(c);
      if (!row) return { verdict: 'defer', reason: 'needs-intrinsic-run' };
      if (row.state === 'ambiguous') return { verdict: 'defer', reason: 'duplicate-intrinsic-record' };
      if (row.state === 'unpinned') return { verdict: 'defer', reason: 'unpinned-intrinsic-report' };
      if (row.failedCheck === 'native-roof-alignment' && c.stockRoofAdvisory) {
        const pin = c.stockRoofAdvisory;
        const bytes = await pinned(pin.report, pin.sha256);
        let report;
        try { if (bytes) report = JSON.parse(bytes); } catch {}
        if (report?.schema === 'mythwrought.detached-stock-roof-phase-advisory.v1' &&
            report.state === 'detached-phase-candidate' && report.scope === 'detached-native-receiving-only' &&
            report.canonicalId === c.canonicalId && report.sourceVersion === c.sourceVersion &&
            report.generator === pin.generator && report.generator === c.generator &&
            report.ordinarySiteVerified === false && report.transferableSiteApproval === false &&
            Array.isArray(report.phase) && report.phase.length === 3 && report.phase.every(Number.isSafeInteger) &&
            /^[a-f0-9]{64}$/.test(report.nativeSnapshot ?? ''))
          return { verdict: 'defer', reason: 'detached-stock-roof-phase-needs-exact-site-and-installed-proof',
            detail: { phase: report.phase, advisory: pin.sha256, legacyFailure: row.reason } };
      }
      if (row.state !== 'native-compatible') return { verdict: 'fail', kind: 'intrinsic', reason: 'native-qualifier-exception',
        detail: { check: row.failedCheck ?? null, reason: row.reason ?? null } };
      return { verdict: 'pass' };
    } },
    { name: 'recorded-gates', version: '1', run: async c => {
      for (const gate of c.gates ?? []) {
        const bytes = await pinned(gate.evidence, gate.sha256);
        if (!bytes) return { verdict: 'defer', reason: 'unpinned-gate-evidence', detail: { evidence: gate.evidence } };
        const files = Object.entries(JSON.parse(bytes).fileSha256 ?? {});
        const drift = [];
        for (const [path, digest] of files) if (sha(await readFile(at(path)).catch(() => Buffer.alloc(0))) !== digest) drift.push(path);
        if (!files.length || drift.length) return { verdict: 'defer', reason: 'recorded-gate-needs-fresh-check', detail: { drift } };
        return { verdict: 'defer', reason: gate.reason, detail: { evidenceSha256: gate.sha256, filesUnchanged: files.length } };
      }
      return { verdict: 'pass' };
    } },
    { name: 'save-capacity', version: '1', run: async c => {
      const roofCells = (await intrinsicRow(c))?.roofAlignment?.roofCells ?? 0;
      return roofCells + (c.siteExistingPack3Cells ?? 0) > PACK3_RUNTIME_LIMIT ? { verdict: 'fail', kind: 'capacity',
        reason: 'pack3-world-cap', detail: { roofCells, existing: c.siteExistingPack3Cells ?? 0, limit: PACK3_RUNTIME_LIMIT } } : { verdict: 'pass' };
    } },
    { name: 'roof-estimate', version: '1', run: async c => {
      const peak = (await intrinsicRow(c))?.roofAlignment?.peak ?? 0;
      return peak > PACK3_RUNTIME_CHUNK_VERTEX_LIMIT ? { verdict: 'triage', reason: 'provisional-roof-over',
        detail: { peak, limit: PACK3_RUNTIME_CHUNK_VERTEX_LIMIT, note: 'qualifier north-alignment estimate, not the renderer verdict' } } : { verdict: 'pass' };
    } },
  ];
  const harness = siteHarness ? await import(pathToFileURL(at(siteHarness)).href) : null;
  const site = { name: 'site-preflight', version: harness?.version ?? 'none',
    run: async (c, pose) => harness ? harness.preflight(c, pose) : { verdict: 'refused', reason: 'no-site-harness' } };
  const handoff = { name: 'writer-boundary', version: '1', run: async c => {
    const existing = admitted.get(c.canonicalId);
    const result = assessOriginalProductionIntake({ entry: { canonicalId: c.canonicalId, sourceVersion: c.sourceVersion, role: c.role,
      classes: c.classes ?? ['village'], biome: c.biome, placement: (await intrinsicRow(c))?.placement ?? null },
      existing: existing?.sourceVersion === c.sourceVersion ? existing : undefined, prefab: null, sites: [] });
    return { state: result.state, wrote: false };
  } };
  return { stages: { cheap, site, handoff }, approvalsSha256: sha(JSON.stringify(approvals)),
    coverage: () => ({ uniqueReports:reports.size, candidates:rows.size }),
    approvalsCurrent: async () => sha(await readFile(approvalFile)) === sha(approvalBytes) };

}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const [candidatesPath, journalPath, outPath, ...rest] = process.argv.slice(2);
  const option = name => rest.find(arg => arg.startsWith('--' + name + '='))?.slice(name.length + 3);
  if (!candidatesPath || !journalPath || !outPath)
    throw Error('Usage: node tools/civilization/prestige-batch-dry-run.mjs CANDIDATES.json JOURNAL.jsonl OUT.json [--site-harness=MODULE] ' +
      '[--site-input=FILE ...] [--poses=3] [--attempts=3] [--ms=60000] [--screen-only] [--no-cheap]');
  if (new Set([candidatesPath,journalPath,outPath].map(p=>resolve(p))).size!==3)
    throw Error('Candidate file, journal and report must be distinct');
  const request = await readFile(candidatesPath);
  const { candidates } = JSON.parse(request);
  const root = process.cwd(), siteHarness = option('site-harness');
  const screenOnly = rest.includes('--screen-only');
  if (screenOnly && (!siteHarness || rest.includes('--no-cheap')))
    throw Error('Advisory screening requires a site harness and keeps cheap guards enabled');
  const relativeHarness = siteHarness && relative(root, resolve(root, siteHarness));
  if (screenOnly && (isAbsolute(relativeHarness) || relativeHarness.split(/[\\/]/)[0] === '..'))
    throw Error('Advisory harness must be inside the checkout so its module closure can be fingerprinted');
  const { stages, approvalsSha256, approvalsCurrent, coverage } = await openBatchStages({ root, siteHarness });
  const gitTree = execFileSync('git', ['rev-parse', 'HEAD^{tree}'], { cwd: root, encoding: 'utf8' }).trim();
  const closure = async () => {
    const deps = await harnessClosure(root, 'tools/civilization/prestige-batch-dry-run.mjs');
    if (siteHarness) deps.push(...await harnessClosure(root, siteHarness));
    return deps;
  };
  const dependencies = await closure();
  const paths = new Set(rest.filter(arg => arg.startsWith('--site-input=')).map(arg => arg.slice('--site-input='.length)));
  if (siteHarness) paths.add(siteHarness);
  for (const c of candidates) {
    if (screenOnly) for (const pose of (c.poses ?? []).slice(0, 8)) if (typeof pose.archive === 'string') paths.add(pose.archive);
    if (c.intrinsic) paths.add(c.intrinsic.report);
    if (c.stockRoofAdvisory) paths.add(c.stockRoofAdvisory.report);
    for (const gate of c.gates ?? []) {
      paths.add(gate.evidence);
      const bytes = await readFile(resolve(root, gate.evidence)).catch(() => null);
      if (bytes && sha(bytes) === gate.sha256) {
        for (const name of Object.keys(JSON.parse(bytes).fileSha256 ?? {})) paths.add(name);
      }
    }
  }
  const readInputs = async () => {
    const names = [...paths].sort(), result=[];
    // Do not open hundreds of large native archives concurrently on Windows.
    for (let i=0; i<names.length; i+=4) result.push(...await Promise.all(names.slice(i,i+4).map(async path => {
      const bytes = await readFile(resolve(root, path)).catch(() => null);
      return [path, bytes && sha(bytes)];
    })));
    return result;
  };
  const inputs = await readInputs();
  const reserved = new Set([...inputs,...dependencies].map(([name])=>resolve(root,name)));
  reserved.add(resolve(root,'assets/civilization/ordinary-desert-production/production-approvals.json.gz'));
  if ([journalPath,outPath].some(p=>reserved.has(resolve(p)))) throw Error('Outputs must be separate from stage inputs');
  const priorScope = sha(JSON.stringify([gitTree, approvalsSha256, runtimeIdentity(), dependencies, inputs]));
  if (rest.includes('--no-cheap')) stages.cheap = []; // comparison only: every building goes straight to site work
  const limits = { posesPerCandidate: Number(option('poses') ?? 3), attemptsPerCandidate: Number(option('attempts') ?? 3),
    msPerCandidate: Number(option('ms') ?? 60000) };
  const started = performance.now();
  const result = await runBatchDryRun({ candidates, stages, limits, priorScope, screenOnly, journal: createFileJournal(journalPath) });
  result.intrinsic = coverage();
  // No dry-run can hold a live queue lease. Reopen all declared inputs before
  // returning nominations, including after a fully journalled restart.
  const current = (await approvalsCurrent()) && sha(await readFile(candidatesPath)) === sha(request) &&
    JSON.stringify(await readInputs()) === JSON.stringify(inputs) &&
    JSON.stringify(await closure()) === JSON.stringify(dependencies) &&
    gitTree === execFileSync('git', ['rev-parse', 'HEAD^{tree}'], {cwd:root,encoding:'utf8'}).trim();
  if (!current) {
    result.state='stale-input';
    result.records=[]; result.order=[]; result.counts={};
    process.exitCode=2;
  }
  result.wallMs = Math.round(performance.now() - started);
  const temp=outPath+'.'+randomUUID()+'.tmp';
  try {
    await writeFile(temp, JSON.stringify(result, null, 1) + '\n', {flag:'wx'});
    await rename(temp,outPath);
  } finally { await rm(temp,{force:true}); }
  console.log(JSON.stringify({ state: result.state, counts: result.counts, work: { executed: result.work.executed, reused: result.work.reused },
    wallMs: result.wallMs }));
}
