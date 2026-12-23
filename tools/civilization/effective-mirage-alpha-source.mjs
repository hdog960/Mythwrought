import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { alphaBuildingScope } from '../../assets/civilization/alpha-1515-scope.mjs';
import { createBoundedBuildingSource } from '../../src/civilization/bounded-building-source.mjs';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const hash = value => sha(JSON.stringify(value));
const pin = /^[a-f0-9]{64}$/;
const ID = 'r1:house:desert:small:005';
const OLD = 'c241a56b13f9a995423d39df3f484fc41c778fd68a9d87aeb46fb43dcd5807cb';
const NEW = 'ae301f9a2fc7dbcf4aa3f299bb7533e9b22696be7064292c44da28569c94c784';
const DECISION = 'alpha-mirage-omit-fireplace';
const SOURCE = 'src/building-pool/roadmap-1a/m2-housing-wave3.mjs';
const BASE_BLOB = '3dd1c207f1c543e7f5139df0e99424a1a03687b3';
const BLOB = '126631950c4cfcb704377faeb62fbcd6859d3321';
const COMMIT = 'ba93eae1ceaf75af1015d5413be95eb9414cb392';
const TREE = '7b95845c5297a679997d66f8cb928f99318ce299';
const APPROVALS = '590f8d64cfa6e27c4cf291505420bf676496dfcf963221bb285990b134e05848';
const CATALOG = '0baaf6288f776d61913dee400adb672a3dbda4f34519eda199d790f162166da4';
const contract = 'd3db02e180f2709d75763177db5b24aff0b6a80044d052353dffab2291681c1f';
export const mirageAdjunctDependencies = Object.freeze([
  'assets/civilization/seed42/catalog-runtime.mjs',
  'src/builder-assets/manual14-layer.mjs',
  'src/builder-assets/pack3-runtime.mjs',
  'src/civilization/bounded-building-source.mjs',
  'src/civilization/settlement-materializer.mjs',
  'src/civilization/village-connection.mjs',
  'src/terrain-mesh-composition.mjs',
  'src/world-height-budget.mjs',
  'tools/civilization/qualify-residential-building-family.mjs',
]);

/** Strict projection only. Do not populate a production membership map with this result. */
export function buildEffectivePendingMirage({ originals, admissions, previous, next }) {
  assert.ok(!admissions.some(row => row.canonicalId === ID), 'Mirage is already admitted');
  const selected = originals.filter(row => row[0] === ID);
  assert.equal(selected.length, 1, 'Missing or duplicate frozen Mirage tuple');
  assert.deepEqual(selected[0], previous, 'Exact frozen Mirage tuple changed');
  assert.deepEqual(previous.slice(0,3), [ID, OLD, 'alpha'], 'Expected exact Mirage base');
  assert.deepEqual(next, [ID, NEW, ...previous.slice(2)], 'Expected exact Mirage replacement');
  assert.ok(!originals.some(row => row[1] === NEW), 'Duplicate revised version in baseline');
  return originals.map(row => row === selected[0] ? next : row);
}

/** Opt-in, no-write developer freeze inspection. The digest is supplied by the reviewing owner,
 * never read from the adjunct. This cannot open a catalog admission, role, site or Save. */
export async function inspectMirageAlphaAdjunct(options) {
  const { adjunctBytes, expectedSha256 } = options;
  assert.ok(pin.test(expectedSha256 ?? '') && adjunctBytes?.length <= 32768 && sha(adjunctBytes) === expectedSha256, 'Adjunct differs from exact owner pin');
  const d = JSON.parse(adjunctBytes);
  assert.equal(d.schema, 'mythwrought.pending-mirage-alpha-adjunct.v1');
  assert.ok(Array.isArray(d.rows) && d.rows.length === 1, 'Adjunct requires exactly one pending row');
  assert.deepEqual(Object.keys(d).sort(), ['base','decisionRef','dependencies','producer','rows','schema','status']);
  assert.equal(d.status, 'pending-no-admission');
  assert.equal(d.decisionRef, DECISION, 'Wrong creator omission decision');
  assert.deepEqual(d.producer, { baseHead:alphaBuildingScope.builderHead, baseTree:alphaBuildingScope.builderTree,
    commit:COMMIT, tree:TREE, path:SOURCE, oldBlob:BASE_BLOB, blob:BLOB }, 'Wrong exact detached producer');
  const [{ previous, next, placementContractSha256 }] = d.rows;
  assert.deepEqual(Object.keys(d.rows[0]).sort(), ['next','placementContractSha256','previous']);
  assert.equal(placementContractSha256, contract, 'Wrong exact Mirage native contract');
  const { root, originalBytes, payloadBytes, producerRepo, gitEnvironment } = options;
  const at = path => readFile(new URL(path, root));
  const [scopeBytes,census,approvals,index] = await Promise.all([
    at('assets/civilization/alpha-1515-scope.mjs'),
    at('docs/developer-checkpoints/evidence/2026-12-14/original-building-architecture-3030-v1200-native.json.gz'),
    at('assets/civilization/ordinary-desert-production/production-approvals.json.gz').then(gunzipSync),
    at('assets/civilization/ordinary-desert-production/catalog.json.gz').then(gunzipSync),
  ]);
  const { admissions } = JSON.parse(approvals);
  const effective = buildEffectivePendingMirage({ originals:alphaBuildingScope.originals, admissions, previous, next });
  assert.deepEqual(d.base, { scopeSha256:sha(scopeBytes), censusSha256:alphaBuildingScope.censusSha256,
    inventoryDigest:alphaBuildingScope.inventoryDigest, productionApprovalsSha256:APPROVALS, productionIndexSha256:CATALOG }, 'Exact baseline pin changed');
  // The old source bundle is immutable. Accept one independently pinned extension
  // for source inspection only. Reconstruct and authenticate its entire original prefix.
  const current = admissions.length === 225;
  const packetPins = current ? [
    'ca1a3ef4a8e59f603376abd6f3b34c9575244d029ebcb88a0167b2b02925cbb9',
    '526b906a4c291d468679fbffa9fb8a8b16f2f2f1900f35bc1193b7eb4d8b5ecb',225
  ] : [APPROVALS,CATALOG,219];
  assert.deepEqual([sha(census),sha(approvals),sha(index),admissions.length],[d.base.censusSha256,...packetPins]);
  if (current) {
    assert.equal(expectedSha256,'f6af7b13b3cf9fac25d221c0bac870ddd2830bbf98ace9042afd58ad85ca8bb5');
    assert.equal(hash({...JSON.parse(approvals),indexSha256:CATALOG,admissions:admissions.slice(0,219)}),APPROVALS);
  }
  assert.deepEqual([effective.length,effective.filter(row=>row[2]==='alpha').length],[3030,1515]);
  assert.ok(admissions.every(a=>effective.some(row=>row[0]===a.canonicalId&&row[1]===a.sourceVersion&&row[2]==='alpha')));
  const dependencies = await Promise.all(mirageAdjunctDependencies.map(async path=>[path,sha(await at(path))]));
  // The upper-mesh staging change requires its own visual evidence. No render or site credit transfers.
  const expected = d.dependencies.map(([path,digest]) => current && path === 'src/terrain-mesh-composition.mjs'
    ? [path,'cc1d9565ffad1e035852841cfae89e64085c592d7f9c005a59153370af378209'] : [path,digest]);
  assert.deepEqual(expected, dependencies, 'Exact current dependency closure changed');
  assert.ok(originalBytes?.length<=512000 && payloadBytes?.length<=512000 && sha(originalBytes)===OLD && sha(payloadBytes)===NEW,
    'Exact authored payload changed');

  const git = (...args)=>execFileSync('git',args,{cwd:producerRepo,encoding:'utf8',env:gitEnvironment}).trim();
  assert.deepEqual([git('rev-parse',COMMIT+'^'),git('rev-parse',COMMIT+'^{tree}'),git('rev-parse',COMMIT+':'+SOURCE),
    git('rev-parse',alphaBuildingScope.builderHead+':'+SOURCE),git('diff-tree','--no-commit-id','--name-only','-r',COMMIT)],
    [alphaBuildingScope.builderHead,TREE,BLOB,BASE_BLOB,SOURCE], 'Detached producer Git object differs from the pinned one-row revision');
  const source={canonicalId:ID,sourcePath:SOURCE,sourceExport:'getM2HousingWave3',sourceBlob:BLOB,version:NEW,producerId:ID};
  const read=createBoundedBuildingSource({schema:'mythwrought.bounded-builder-source.v1',builderHead:COMMIT,builderTree:TREE,
    records:[{...source,bytes:payloadBytes.length}]},{expectedBuilderHead:COMMIT,readBytes:async()=>payloadBytes});
  const newBlueprint = await read({...source,sourceSelection:'bounded'});
  const baseline=JSON.parse(originalBytes), lamp=baseline.placements[647];
  assert.deepEqual([lamp.asset,lamp.at,lamp.orientation],['pack4:064',[6,1,4],'north']);
  assert.deepEqual(newBlueprint.placements,baseline.placements.filter((_,i)=>i!==647));
  assert.deepEqual(newBlueprint.walkable.filter(at=>String(at)!=='6,1,4'),baseline.walkable);
  assert.equal(newBlueprint.walkable.filter(at=>String(at)==='6,1,4').length,1);
  assert.deepEqual(newBlueprint.dependencies,baseline.dependencies.filter(row=>row.asset!==lamp.asset));
  for(const key of Object.keys(baseline))
    if(!['placements','walkable','dependencies'].includes(key))assert.deepEqual(newBlueprint[key],baseline[key]);
  assert.deepEqual(Object.keys(newBlueprint),Object.keys(baseline));
  const pending=Object.freeze({...source,previousVersion:OLD,placementContractSha256:contract});
  return Object.freeze({status:'pending-effective-source-only',grantsAuthority:false,productionSelections:admissions.length,
    counts:Object.freeze({originals:effective.length,alpha:1515}), effectiveInventoryDigest:hash(effective.map(row=>row.slice(0,2))),
    dependencyDigest:hash(dependencies),adjunctSha256:expectedSha256,
    effectiveSource:canonicalId=>canonicalId===ID?pending:null});
}
