import { MAX_VILLAGE_PLACEMENT_STAGE_LENGTH } from '../../src/civilization/placement-stage.mjs';
import { inspectPlacementVisualPreflight } from './inspect-placement-visual-preflight.mjs';

const usage = `Usage: node tools/civilization/check-placement-visual-input.mjs SHA256 SITE GENERATOR ID SOURCE_SHA256 X,Y,Z TURN < placement-stage.json

Supply independently reviewed pins for the exact original, pose, scope and raw stage.
Example site: civ:surface-v1:19:3:4. Generator: mythwrought-world-ascension-v120.
Read raw UTF-8 placement bytes from stdin (maximum 2 MiB); do not reserialize JSON.
On Windows, use cmd.exe input redirection or a byte-preserving pipe (not Get-Content).
Outputs a deterministic JSON visual-input description, not a visual pass or approval.
No browser, game, or save is opened. Exit 0 for success, 1 for refusal, 2 for bad usage.
`;
const integer = /^(?:0|-?[1-9][0-9]*)$/;
const args = process.argv.slice(2);
if (args.length === 1 && args[0] === '--help') {
  process.stdout.write(usage);
} else {
  const [expectedSha256, site, generator, canonicalId, sourceVersion, position, turn] = args;
  const coordinates = position?.split(',');
  if (args.length !== 7 || coordinates.length !== 3 ||
      !coordinates.every(value => integer.test(value) && Number.isSafeInteger(Number(value))) ||
      !/^[0-3]$/.test(turn)) {
    process.stderr.write(usage);
    process.exitCode = 2;
  } else {
    try {
      let length = 0;
      const chunks = [];
      for await (const chunk of process.stdin) {
        length += chunk.length;
        if (length > MAX_VILLAGE_PLACEMENT_STAGE_LENGTH) throw new Error('Visual stage byte length/type limit');
        chunks.push(chunk);
      }
      const result = inspectPlacementVisualPreflight(Buffer.concat(chunks, length), {
        expectedSha256, scope: { site, seed: Number(site.split(':')[2]), generator },
        plot: { canonicalId, sourceVersion, origin: coordinates.map(Number), turns: Number(turn) },
      });
      console.log(JSON.stringify(result));
    } catch (error) {
      console.error('Visual input refused: ' + error.message);
      process.exitCode = 1;
    }
  }
}
