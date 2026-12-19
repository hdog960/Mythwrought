import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const target = pathToFileURL(resolve('src/civilization/village-plot.mjs')).href;
const ids = new Set(['r1:house:enchanted-forest:medium:002', 'r1:house:enchanted-forest:small:003']);
const output = process.env.EF_HIGHER_DIAGNOSTIC;
assert.ok(output);
const results = Object.create(null);
function higherBase(contract, minimum, screen, createPlan) {
  assert.ok(ids.has(contract.canonicalId));
  const row = results[contract.canonicalId] ??= { lowestSectionRefusals: 0, higherBasesChecked: 0,
    higherSectionFits: 0, sectionRefusals: {}, physicalRefusals: {}, localCandidates: [], sectionFitSamples: [] };
  row.lowestSectionRefusals++;
  for (let rise = 1; rise <= contract.maxFoundationDepth; rise++) {
    const pose = { origin: [minimum.origin[0], minimum.origin[1] + rise, minimum.origin[2]], turns: minimum.turns };
    row.higherBasesChecked++;
    const section = screen(pose);
    if (section) {
      row.sectionRefusals[section] = (row.sectionRefusals[section] ?? 0) + 1;
      continue;
    }
    row.higherSectionFits++;
    const plan = createPlan(pose);
    if (row.sectionFitSamples.length < 16) row.sectionFitSamples.push({ minimum, pose,
      physicalRefusal: plan.ok ? null : plan.reason });
    if (!plan.ok) {
      row.physicalRefusals[plan.reason] = (row.physicalRefusals[plan.reason] ?? 0) + 1;
      continue;
    }
    row.localCandidates.push({ minimum, pose, foundationCells: plan.foundationCells, entrances: plan.entrances });
    return plan;
  }
}
globalThis.__easternForestHigherFootingStudy = higherBase;
const original = '    const pose = { origin: [x, highest + 1, z], turns };\n' +
  '    const screened = screenPose?.(pose);\n' +
  "    if (screened === false || typeof screened === 'string')\n" +
  "      return { ok: false, reason: screened || 'plot-render-budget' };\n" +
  '    const plan = planBuildingPlacement(contract, pose, {';
const replacement = '    const pose = { origin: [x, highest + 1, z], turns };\n' +
  '    const screened = screenPose?.(pose);\n' +
  '    const planAt = candidatePose => planBuildingPlacement(contract, candidatePose, {';
const closing = "    if (!plan.ok) return plan;\n    const lanes = plan.entrances.map";
const replacementClosing = "    const plan = screened === 'pack3-section-budget' && supportApproach && !tradeApproach\n" +
  '      ? globalThis.__easternForestHigherFootingStudy(contract, pose, screenPose, planAt)\n' +
  "      : screened === false || typeof screened === 'string' ? null : planAt(pose);\n" +
  "    if (!plan) return { ok: false, reason: screened || 'plot-render-budget' };\n" +
  '    if (!plan.ok) return plan;\n    const lanes = plan.entrances.map';
registerHooks({ load(url, context, next) {
  const loaded = next(url, context);
  if (url !== target) return loaded;
  const source = String(loaded.source);
  assert.equal(source.split(original).length, 2);
  assert.equal(source.split(closing).length, 2);
  return { ...loaded, source: source.replace(original, replacement).replace(closing, replacementClosing) };
}});
process.on('exit', code => {
  writeFileSync(output, JSON.stringify({ scope: 'Only existing lowest no-cut Pack 3 section refusals were eligible for an elevated-base diagnostic.',
    exitCode: code, results }, null, 2) + '\n', { flag: 'wx' });
});
