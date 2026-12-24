import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { deriveHealerStation } from '../../src/civilization/healer-station.mjs';
import { ordinaryVillageHealerFor, healerSettlementFor } from '../../src/civilization/ordinary-village-healer.mjs';
import { receiveVillageHealerSite, verifyVillageHealerTreatment } from './village-healer-site.mjs';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const pin = /^[0-9a-f]{64}$/;

/**
 * Owner intake for a registered Village healers-house. Caller selects no job by category alone.
 * Two Villages, each with its own pair, installed wound and treatment, Settings Save and stopped-origin
 * offline recovery, on the same sealed build as that site's visual walk. Returns the pins it read.
 */
export function assertRegisteredHealerStation(authored, registeredSource) {
  const registered = JSON.parse(JSON.stringify(registeredSource));
  // Only exact authored absence admits an omitted optional field. A genuine doorway still requires its full identity.
  if (authored.doorway === null && !Object.hasOwn(registered, 'doorway')) registered.doorway = null;
  assert.deepEqual(authored, registered, 'The registered station differs from the one these bytes derive');
}
export async function verifyReviewedVillageHealer({ entry, prefab, sites, readArtifact }) {
  const source = ordinaryVillageHealerFor(entry);
  assert.ok(source, 'Only a registered Village healers-house may use the village healer evidence');
  assert.deepEqual([entry.role, entry.biome, entry.classes], ['healer', source.biome, [healerSettlementFor(source)]], 'The village healer role needs one exact Village row');
  assert.match(source.placementContractSha256 ?? '', pin, 'Pin this row\'s placement contract in ordinaryVillageHealerSources first');
  assert.equal(sha(JSON.stringify(entry.placement)), source.placementContractSha256, 'The catalog placement contract differs from the pinned one');
  assert.equal(prefab.subject.role, 'healer');
  assert.equal(sites.length, 2, 'Two independent Villages are required');
  assert.equal(typeof readArtifact, 'function');
  const read = async artifact => {
    assert.match(artifact ?? '', pin);
    const bytes = await readArtifact(artifact);
    assert.ok(bytes && sha(bytes) === artifact, 'Reviewed artifact is missing or changed: ' + artifact);
    return Buffer.from(bytes);
  };
  const open = async artifact => JSON.parse(await read(artifact));

  // Two strict shapes: the typed institutional receipt is the source itself, with all three installed pins the same treatment run; the Prestige receipt keeps its distinct visual walk.
  const authored = prefab.evidence.authoredRole.artifactSha256, typedRole = authored === source.sourceVersion;
  const witness = typedRole ? null : (await open(authored)).reservedWitness ?? {};
  if (!typedRole) assert.equal(witness.healerSourceSha256, source.sourceVersion, 'The authored role must carry the exact original bytes');
  // The station comes from the original bytes themselves, never from a report.
  const station = deriveHealerStation(JSON.parse(await read(source.sourceVersion)));
  const { canonicalId, waitingRoom, treatmentRoom, level, floor, course, patient, extents, entrance, entry: walkIn, doorway } = station;
  assertRegisteredHealerStation({ waitingRoom, treatmentRoom, level, floor, course, patient, extents, entrance, entry: walkIn, doorway }, source.station);
  assert.equal(canonicalId, source.canonicalId);

  const records = typedRole ? sites.map(({ evidence }) => evidence.gameplay?.artifactSha256) : witness.healerTreatmentReports;
  assert.ok(Array.isArray(records) && records.length === 2 && new Set(records).size === 2, 'Two distinct treatment reports are required');
  assert.equal(new Set(sites.map(({ scope }) => scope.seed)).size, 2, 'The two Villages must be in different worlds');
  const pins = [];
  for (const site of sites) {
    const { scope: s, evidence } = site;
    assert.deepEqual([s.classification, s.biome, s.turns, s.servicePath], [healerSettlementFor(source), source.biome, 0, 'ordinary'], 'An ordinary unturned Village is required');
    assert.ok(['ordinary', 'prestige'].includes(s.placementAuthority), 'Stock placement authority is required');
    const pairSha256 = evidence.bearing.artifactSha256;
    assert.equal(evidence.road.artifactSha256, pairSha256, 'Bearing and road must be one pair');
    const received = receiveVillageHealerSite(await read(pairSha256), { pairSha256, placementContract:entry.placement });
    assert.deepEqual([s.site, s.seed, s.generator, s.origin, s.placementSha256, s.pavingSha256],
      [received.scope.site, received.scope.seed, received.scope.generator, received.plot.origin, received.placementSha256, received.pavedStageSha256],
      'The site receipt differs from its pair');
    const gameplay = evidence.gameplay.artifactSha256;
    if (typedRole) assert.deepEqual([evidence.settingsSave?.artifactSha256, evidence.offlineRecovery?.artifactSha256], [gameplay, gameplay], 'The treatment, Save and offline recovery must come from one installed run');
    else {
      const walk = await open(gameplay);
      assert.ok(walk.ok === true && walk.manifestPin === s.runtimeDependenciesSha256, 'The visual walk must pass on this site\'s sealed build');
    }
    const matches = [];
    for (const record of records) {
      const report = await open(record);
      if (report.scope?.site === s.site) matches.push([record, report]);
    }
    assert.equal(matches.length, 1, 'Exactly one treatment report must name ' + s.site);
    const [[reportSha256, report]] = matches;
    assert.ok(!typedRole || reportSha256 === gameplay, 'The site receipt names another site\'s treatment run');
    assert.equal(report.manifestSha256, s.runtimeDependenciesSha256, 'The treatment ran on a different build than the site receipt');
    verifyVillageHealerTreatment({ report, journal: (await read(report.warm.journalSha256)).toString(), received });
    pins.push(reportSha256, report.warm.journalSha256, pairSha256);
  }
  return pins;
}
