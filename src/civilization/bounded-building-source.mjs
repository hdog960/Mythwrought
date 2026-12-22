const versionPattern = /^[a-f0-9]{64}$/;
const gitPattern = /^[a-f0-9]{40}$/;
const evidencePattern = /^sha256:[a-f0-9]{64}(?:#[a-z0-9:/_-]+)?$/;
const productionEvidence = ['structural', 'functional', 'visual', 'placement', 'approval'];
const compiledVersion = 'compiled-cells-and-source';
const encoder = new TextEncoder();
const decoder = new TextDecoder('utf-8', { fatal: true });

async function sha256(bytes) {
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
}

async function readGeometryResponse(fetchGeometry, directory, name, expectedBytes) {
  const response = await fetchGeometry(new URL(name, directory), { redirect: 'error' });
  if (!response.ok || !response.body) {
    await response.body?.cancel();
    throw new Error('Bounded building source HTTP ' + response.status);
  }
  const reader = response.body.getReader();
  const chunks = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value.byteLength > expectedBytes - size) {
        await reader.cancel();
        throw new Error('Bounded building source size mismatch');
      }
      if (value.byteLength) chunks.push(value);
      size += value.byteLength;
    }
  } finally {
    reader.releaseLock();
  }
  if (size !== expectedBytes) throw new Error('Bounded building source size mismatch');
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return bytes;
}

/** Read one verified producer output from a byte port or a streamed HTTP directory. */
export function createBoundedBuildingSource(manifest, {
  expectedBuilderHead, readBytes, geometryDirectory, fetchGeometry = globalThis.fetch,
} = {}) {
  const directory = geometryDirectory === undefined ? null : new URL(geometryDirectory);
  const validTransport = directory ? readBytes === undefined && typeof fetchGeometry === 'function' &&
    ['http:', 'https:'].includes(directory.protocol) : typeof readBytes === 'function';
  if (manifest?.schema !== 'mythwrought.bounded-builder-source.v1' ||
      !gitPattern.test(expectedBuilderHead ?? '') || manifest.builderHead !== expectedBuilderHead ||
      !Array.isArray(manifest.records) || !validTransport) {
    throw new TypeError('Invalid bounded building source manifest');
  }
  if (directory && !directory.pathname.endsWith('/')) directory.pathname += '/';
  const records = new Map();
  for (const record of manifest.records) {
    const { canonicalId, version, sourceBlob, sourcePath, sourceExport, producerId, bytes, payloadSha256 } = record;
    if (![canonicalId, sourcePath, sourceExport, producerId, version, sourceBlob].every(value => typeof value === 'string' && value.length > 0) ||
        records.has(canonicalId) || !versionPattern.test(version) || !gitPattern.test(sourceBlob) ||
        (payloadSha256 !== undefined && (typeof payloadSha256 !== 'string' || !versionPattern.test(payloadSha256))) ||
        !Number.isSafeInteger(bytes) || bytes < 2 || bytes >= Number.MAX_SAFE_INTEGER) {
      throw new TypeError('Invalid bounded building source record');
    }
    records.set(canonicalId, Object.freeze({ ...record }));
  }
  return async source => {
    const record = records.get(source?.canonicalId);
    if (!record || source.sourceSelection !== 'bounded' || source.version !== record.version ||
        source.sourceBlob !== record.sourceBlob || source.sourcePath !== record.sourcePath ||
        source.sourceExport !== record.sourceExport || (source.producerId ?? source.canonicalId) !== record.producerId ||
        (source.versionBasis === compiledVersion) !== (record.payloadSha256 !== undefined)) {
      throw new Error('Bounded building source identity mismatch');
    }
    const name = record.version + '.json';
    const payload = directory ? await readGeometryResponse(fetchGeometry, directory, name, record.bytes) :
      await readBytes(name, record.bytes);
    if (!(payload instanceof Uint8Array) || payload.byteLength !== record.bytes) {
      throw new Error('Bounded building source size mismatch');
    }
    const bytes = directory ? payload : Uint8Array.from(payload);
    if (await sha256(bytes) !== (record.payloadSha256 ?? record.version))
      throw new Error('Bounded building source content mismatch');
    const blueprint = JSON.parse(decoder.decode(bytes));
    if (blueprint?.id !== record.producerId) throw new Error('Bounded building blueprint identity mismatch');
    // Older catalog versions identify the producer blob and geometry together.
    // They still require an independent digest of the complete transferred JSON.
    if (source.versionBasis === compiledVersion) {
      const geometry = blueprint.cells ?? blueprint.voxels ?? blueprint.placements;
      if (!Array.isArray(geometry)) throw new Error('Bounded building compiled geometry is missing');
      const signature = await sha256(encoder.encode(JSON.stringify(geometry)));
      if (signature !== source.signature || await sha256(encoder.encode(record.sourceBlob + '\n' + signature)) !== record.version)
        throw new Error('Bounded building compiled version mismatch');
    }
    return blueprint;
  };
}

/** Open a pinned package through the original catalog owner without loading geometry. */
export async function openBoundedBuildingCatalog(geometryDirectory, {
  expectedBuilderHead, expectedIndexBytes, expectedIndexSha256, createBuildingCatalog,
  admissions = [], payloadDirectory = geometryDirectory, fetchGeometry = globalThis.fetch,
} = {}) {
  const directory = new URL(geometryDirectory);
  if (!['http:', 'https:'].includes(directory.protocol) || !gitPattern.test(expectedBuilderHead ?? '') ||
      !Number.isSafeInteger(expectedIndexBytes) || expectedIndexBytes < 2 || !versionPattern.test(expectedIndexSha256 ?? '') ||
      typeof createBuildingCatalog !== 'function' || typeof fetchGeometry !== 'function') {
    throw new TypeError('Invalid bounded building catalog connection');
  }
  if (!directory.pathname.endsWith('/')) directory.pathname += '/';
  const bytes = await readGeometryResponse(fetchGeometry, directory, 'catalog.json', expectedIndexBytes);
  if (await sha256(bytes) !== expectedIndexSha256) throw new Error('Bounded building catalog content mismatch');
  const { schema, geometry, ledger, sources } = JSON.parse(decoder.decode(bytes));
  if (schema !== 'mythwrought.bounded-builder-catalog.v1' || !Array.isArray(sources) ||
      geometry?.records?.length !== sources.length || sources.some(source => source?.sourceSelection !== 'bounded')) {
    throw new TypeError('Invalid bounded building catalog index');
  }
  const loadSource = createBoundedBuildingSource(geometry, { expectedBuilderHead, geometryDirectory: payloadDirectory, fetchGeometry });
  return createBuildingCatalog(ledger, { sources, loadSource, admissions });
}


// Reviewed admissions are scoped to the native placement that earned them.
export async function openReviewedBoundedSettlementCatalog(geometryDirectory, {
  expectedApprovalBytes, expectedApprovalSha256, expectedScope, expectedBuilderHead, expectedIndexSha256,
  approvalName = 'approvals.json', fetchGeometry = globalThis.fetch, ...catalogOptions
} = {}) {
  const directory = new URL(geometryDirectory);
  if (!['http:', 'https:'].includes(directory.protocol) || !expectedScope ||
      !Number.isInteger(expectedScope.seed) || typeof expectedScope.site !== 'string' || typeof expectedScope.generator !== 'string' ||
      !Number.isSafeInteger(expectedApprovalBytes) || expectedApprovalBytes < 2 ||
      !versionPattern.test(expectedApprovalSha256 ?? '') || typeof fetchGeometry !== 'function' ||
      typeof approvalName !== 'string' || !/^[a-z][a-z0-9-]*\.json$/.test(approvalName))
    throw new TypeError('Invalid reviewed settlement catalog connection');
  if (!directory.pathname.endsWith('/')) directory.pathname += '/';
  const bytes = await readGeometryResponse(fetchGeometry, directory, approvalName, expectedApprovalBytes);
  if (await sha256(bytes) !== expectedApprovalSha256) throw Error('Settlement approval packet content mismatch');
  const { schema, builderHead, indexSha256, scope, placementSha256, pavedStageSha256, admissions } = JSON.parse(decoder.decode(bytes));
  if (schema !== 'mythwrought.bounded-builder-approvals.v1' || builderHead !== expectedBuilderHead ||
      indexSha256 !== expectedIndexSha256 || scope?.seed !== expectedScope.seed || scope.site !== expectedScope.site ||
      scope.generator !== expectedScope.generator || !versionPattern.test(placementSha256 ?? '') ||
      !versionPattern.test(pavedStageSha256 ?? '') || !Array.isArray(admissions) || admissions.length === 0 ||
      admissions.some(admission => admission.receipts?.approval === 'isolated-planner-rehearsal-only'))
    throw Error('Settlement approval packet does not match the pinned scope and index');
  const catalog = await openBoundedBuildingCatalog(directory, { ...catalogOptions, expectedBuilderHead, expectedIndexSha256,
    fetchGeometry, admissions });
  return Object.freeze({ catalog, scope: Object.freeze(scope), placementSha256, pavedStageSha256 });
}

/** Open portable admissions. A reviewed site packet grants only its original scope. */
export async function openProductionBoundedSettlementCatalog(geometryDirectory, {
  expectedApprovalBytes, expectedApprovalSha256, expectedBuilderHead, expectedIndexSha256,
  fetchGeometry = globalThis.fetch, ...catalogOptions
} = {}) {
  const directory = new URL(geometryDirectory);
  if (!['http:', 'https:'].includes(directory.protocol) || !gitPattern.test(expectedBuilderHead ?? '') ||
      !versionPattern.test(expectedIndexSha256 ?? '') || !versionPattern.test(expectedApprovalSha256 ?? '') ||
      !Number.isSafeInteger(expectedApprovalBytes) || expectedApprovalBytes < 2 || typeof fetchGeometry !== 'function')
    throw new TypeError('Invalid production settlement catalog connection');
  if (!directory.pathname.endsWith('/')) directory.pathname += '/';
  const bytes = await readGeometryResponse(fetchGeometry, directory, 'production-approvals.json', expectedApprovalBytes);
  if (await sha256(bytes) !== expectedApprovalSha256) throw Error('Production settlement approval packet content mismatch');
  const { schema, builderHead, indexSha256, admissions } = JSON.parse(decoder.decode(bytes));
  if (schema !== 'mythwrought.production-building-approvals.v1' || builderHead !== expectedBuilderHead ||
      indexSha256 !== expectedIndexSha256 || !Array.isArray(admissions) || admissions.length === 0 ||
      admissions.some(admission => !productionEvidence.every(gate =>
        typeof admission?.receipts?.[gate] === 'string' && evidencePattern.test(admission.receipts[gate])) ||
        admission.residentCapacity !== undefined && (!Number.isSafeInteger(admission.residentCapacity) ||
          admission.residentCapacity < 1 || admission.residentCapacity > 64)))
    throw Error('Production settlement evidence does not match the pinned Builder and catalog');
  const lighthouseRows=new Map();
  for(const a of admissions){
    const r=a.lighthouseSignalRole;
    if(r===undefined)continue;
    if(!/^r1:lighthouse:[a-z-]+:(small|medium|large):\d+$/.test(a.canonicalId)||
       r.role!=='lighthouse-signal'||r.canonicalId!==a.canonicalId||r.sourceVersion!==a.sourceVersion||
       !versionPattern.test(r.prefabReceiptSha256??'')||!Array.isArray(r.siteReceiptSha256)||
       r.siteReceiptSha256.length!==2||new Set(r.siteReceiptSha256).size!==2||
       r.siteReceiptSha256.some(pin=>!versionPattern.test(pin))||
       !a.settlements?.includes('village')||lighthouseRows.has(a.canonicalId))
      throw Error('Invalid typed lighthouse approval');
    lighthouseRows.set(a.canonicalId,Object.freeze({...r,siteReceiptSha256:Object.freeze(r.siteReceiptSha256.slice())}));
  }
  const catalog = await openBoundedBuildingCatalog(directory, { ...catalogOptions, expectedBuilderHead,
    expectedIndexSha256, fetchGeometry, admissions });
  const residences = new Map(admissions.filter(admission => admission.residentCapacity !== undefined).map(admission =>
    [admission.canonicalId, admission.residentCapacity]));
  if ([...residences.keys()].some(id => catalog.get(id)?.category !== 'house'))
    throw Error('Production residence capacity requires an original house');
  return Object.freeze({ catalog, qualifiedVersions: admissions.length,
    lighthouseSignalRole:plot=>{
      const role=lighthouseRows.get(plot?.canonicalId),entry=catalog.get(plot?.canonicalId);
      return role?.sourceVersion===plot?.sourceVersion&&entry?.sourceVersion===role?.sourceVersion?role:null;
    },
    residentCapacity: entry => catalog.get(entry?.canonicalId) === entry ? residences.get(entry.canonicalId) ?? 0 : 0 });
}
