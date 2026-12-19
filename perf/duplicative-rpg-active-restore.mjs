import assert from 'node:assert/strict';
import {execFileSync, spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {registerHooks} from 'node:module';
import {cpus} from 'node:os';
import {fileURLToPath} from 'node:url';

const repo = fileURLToPath(new URL('../', import.meta.url));
const sourceRoot = new URL('../src/', import.meta.url).href;
const script = fileURLToPath(import.meta.url);
const [baseline, candidate] = process.argv.slice(2);
const commit = value => /^[a-f0-9]{40}$/u.test(value ?? '');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');

async function measure(source) {
  assert.ok(commit(source));
  // Load all local runtime dependencies from the measured revision. Loading
  // the source and constructing the workload are outside the timed section.
  registerHooks({load(url, context, next) {
    if (!url.startsWith(sourceRoot)) return next(url, context);
    const path = 'src/' + decodeURIComponent(url.slice(sourceRoot.length));
    const contents = execFileSync('git', ['show', source + ':' + path], {cwd: repo});
    return {shortCircuit: true, format: 'module', source: contents};
  }});
  const {LifetimeWriter} = await import('../src/duplicative-rpg/recording.mjs');
  const {DuplicativeSession, MODE, SAVE_SCHEMA} = await import('../src/duplicative-rpg/session.mjs');
  const pose = t => ({x: .5 + Math.sin(t) * .4, y: 3, z: .5 + Math.cos(t) * .4, yaw: t / 1700, pitch: 0});
  const identity = {seed: 179, generator: 'native-microbenchmark', startTime: 0, dimension: 'overworld', spawn: pose(0)};
  const craft = count => ({domain: 'craft', operation: 'deterministic', inventory: [['material', {item: 'cordage', count}]]});
  function fixture(samples) {
    const writer = new LifetimeWriter(1);
    for (let step = 1; step <= samples; step++) {
      const at = step * 10000;
      writer.append({at, kind: 'move', pose: pose(step)});
      if (step % 100 === 0) writer.append({at, kind: 'action', receipt: craft(step / 100)});
    }
    return {state: {mode: MODE, schema: SAVE_SCHEMA, identity, clock: samples * 10000,
      lives: 0, discovery: [], active: writer.snapshot()}, recordings: []};
  }
  let applied = 0;
  const ports = {openSource: () => ({seed: 179, natural: (_x, y) => y < 3 ? 3 : 0}),
    openProjection: () => ({apply() { applied++; return true; }})};
  DuplicativeSession.restore(fixture(10000), ports);
  const samples = 120000, saved = fixture(samples);
  applied = 0;
  globalThis.gc();
  const started = performance.now(), initialCpu = process.cpuUsage();
  const restored = DuplicativeSession.restore(saved, ports);
  const wallMs = performance.now() - started, cpu = process.cpuUsage(initialCpu);
  assert.equal(applied, samples / 100);
  assert.deepEqual(restored.player.pose, pose(samples));
  assert.deepEqual(restored.checkpoint().state.active, saved.state.active);
  restored.move(restored.clock + 10000, pose(samples + 1));
  restored.action(restored.clock, craft(samples / 100 + 1));
  const next = restored.checkpoint();
  return {source, cpuMs: (cpu.user + cpu.system) / 1000, wallMs,
    evidence: {events: saved.state.active.count, archiveBytes: saved.state.active.data.length,
      originalSha256: digest(saved.state.active.data), nextSha256: digest(next.state.active.data),
      appliedIncludingAppend: applied}};
}

if (baseline === '--worker') {
  console.log(JSON.stringify(await measure(candidate)));
} else {
  assert.ok(commit(baseline) && commit(candidate), 'Pass the baseline and candidate full Git commit IDs');
  const order = [baseline, candidate, candidate, baseline, baseline, candidate];
  const samples = order.map(source => {
    const run = spawnSync(process.execPath, ['--expose-gc', script, '--worker', source], {cwd: repo, encoding: 'utf8'});
    if (run.status !== 0) throw run.error ?? new Error(run.stderr);
    return JSON.parse(run.stdout);
  });
  const evidence = samples[0].evidence;
  for (const sample of samples) assert.deepEqual(sample.evidence, evidence);
  const median = values => values.sort((a, b) => a - b)[Math.floor(values.length / 2)];
  const summarize = source => {
    const runs = samples.filter(sample => sample.source === source);
    return {source, cpuMs: median(runs.map(run => run.cpuMs)), wallMs: median(runs.map(run => run.wallMs))};
  };
  console.log(JSON.stringify({runtime: process.version, platform: process.platform, cpu: cpus()[0].model,
    baseline: summarize(baseline), candidate: summarize(candidate), evidence,
    samples: samples.map(({source, cpuMs, wallMs}) => ({source, cpuMs, wallMs}))}, null, 2));
}
