import assert from 'node:assert/strict';
import test from 'node:test';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {consecutiveVillageRoadStages,openVillagePlacementStage} from '../src/civilization/placement-stage.mjs';
import {bindTownJourneyRoster} from '../tools/civilization/town-journey-roster.mjs';

const id = ['r2:butcher:desert:small:01','r1:inn:desert:small:003'];
const plot = (i, x) => ({canonicalId:id[i], sourceVersion:String(i+1).repeat(64),
  origin:[x,10,20], turns:i, entrances:[{at:[x+2,11,20],facing:'east'}], bounds:{min:[x-1,10,19],max:[x+3,15,23]}});
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const roadPlot = ({sourceVersion, ...p}) => ({...p, approaches:[[[p.origin[0]+3,11,20]]]});
const layout = (...plots) => ({complete:true, plots:plots.map(roadPlot)});
const {bounds: _a, ...butcher} = plot(0,10);
const {bounds: _b, ...inn} = plot(1,20);
const stage = [butcher,inn];
const draft = [plot(0,10),plot(1,20)];
const first = layout(plot(0,8),plot(1,22));
const partial = layout(plot(0,10),plot(1,22));
const exact = layout(plot(1,20),plot(0,10));

test('matches the entire staged roster, not first complete layout or featured pose', () => {
  assert.equal(bindTownJourneyRoster(stage, draft, [first,partial,exact]).get(id[0]), exact.plots[1]);
});
test('refuses no-match, duplicate/ambiguous rows, wrong stage version, and altered bounds', () => {
  assert.throws(() => bindTownJourneyRoster(stage,draft,[first,partial]), /destination layout/);
  assert.throws(() => bindTownJourneyRoster(stage,draft,[exact,structuredClone(exact)]), /destination layout/);
  const differentLane = structuredClone(exact);
  differentLane.plots[0].approaches[0][0][1]--;
  assert.throws(() => bindTownJourneyRoster(stage,draft,[exact,differentLane]), /destination layout/);
  const missingLane = structuredClone(exact);
  missingLane.plots[0].approaches = [];
  assert.throws(() => bindTownJourneyRoster(stage,draft,[missingLane]), /destination layout/);
  assert.throws(() => bindTownJourneyRoster([{...butcher, sourceVersion:'4'.repeat(64)},inn],draft,[exact]), /staged plot roster/);
  const changed = structuredClone(exact);
  changed.plots[0].bounds.max[0]++;
  assert.throws(() => bindTownJourneyRoster(stage,draft,[changed]), /destination layout/);
});
test('old exact reviewed Town native archive has a unique complete layout', async () => {
  const bytes = await readFile(new URL('../docs/developer-checkpoints/evidence/2026-12-14/ordinary-coppermarket-v1078-native.json.gz', import.meta.url));
  assert.equal(digest(bytes),'998baba209038c01abf0120703d915f254a9c7dd0d48e06c14fc7dfc6932d638');
  const [old] = JSON.parse(gunzipSync(bytes)).rows;
  assert.equal(old.site.id,'civ:surface-v1:1467945716:5:1');
  const pairBytes = await readFile(new URL('../docs/developer-checkpoints/evidence/2026-12-14/ordinary-desert-town-v1080-native-stages.json.gz', import.meta.url));
  assert.equal(digest(pairBytes),'7912aba8044b526e5ba86ecc575b1197f0893c3c130f6b65485f7588712f72ef');
  const { placement, paving } = JSON.parse(gunzipSync(pairBytes));
  assert.deepEqual([digest(placement),digest(paving)],[old.placementSha256,old.pavingSha256]);
  const scope = {site:old.site.id,seed:old.seed,generator:old.generator};
  assert.ok(consecutiveVillageRoadStages(placement,paving,scope));
  const bound = bindTownJourneyRoster(openVillagePlacementStage(paving,scope).stage.plots,old.plots,old.roads);
  assert.equal(bound.size,12);
  assert.equal(bound.get(id[0]), old.roads.find(r=>r.complete).plots.find(r=>r.canonicalId===id[0]));
});
