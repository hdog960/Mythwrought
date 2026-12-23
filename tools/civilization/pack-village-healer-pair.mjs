// Developer-only. Turns one stock institution probe result (placement + paving) into the pinned pair bytes the
// Village healer intake reads, and authenticates them before writing. It plans, signs and admits nothing.
//   node tools/civilization/pack-village-healer-pair.mjs PROBE.institution.json NEW_PAIR.json
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';
import { receiveVillageHealerSite } from './village-healer-site.mjs';

/** The pair bytes: the placement's own scope in front of its placement and paving records, compact, as the Garden-Court Town pairs. */
export function packVillageHealerPair({ placement, paving }) {
  const bytes = JSON.stringify({ scope: villagePlacementStageScope(placement), placement, paving });
  const pairSha256 = createHash('sha256').update(bytes).digest('hex');
  const received = receiveVillageHealerSite(bytes, { pairSha256 });
  return { bytes, pairSha256, received };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const [input, output] = process.argv.slice(2);
  const { bytes, pairSha256, received } = packVillageHealerPair(JSON.parse(await readFile(input, 'utf8')));
  await writeFile(output, bytes, { flag: 'wx' });
  const { scope, plot, placementSha256, pavedStageSha256, patient, healerId, approach, route } = received;
  console.log(JSON.stringify({ pairSha256, scope, plot, placementSha256, pavedStageSha256, patient, healerId,
    approachSteps: approach.length, workerRoute: route.length, admitted: false }));
}
