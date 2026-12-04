const versionPattern = /^[a-f0-9]{64}$/;
const gitPattern = /^[a-f0-9]{40}$/;
const compiledVersion = 'compiled-cells-and-source';
const encoder = new TextEncoder();
const decoder = new TextDecoder('utf-8', { fatal: true });

async function sha256(bytes) {
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
}

/** Read one verified producer output for createBuildingCatalog's loadSource port. */
export function createBoundedBuildingSource(manifest, { expectedBuilderHead, readBytes } = {}) {
  if (manifest?.schema !== 'mythwrought.bounded-builder-source.v1' ||
      !gitPattern.test(expectedBuilderHead ?? '') || manifest.builderHead !== expectedBuilderHead ||
      !Array.isArray(manifest.records) || typeof readBytes !== 'function') {
    throw new TypeError('Invalid bounded building source manifest');
  }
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
    const payload = await readBytes(record.version + '.json', record.bytes);
    if (!(payload instanceof Uint8Array) || payload.byteLength !== record.bytes) {
      throw new Error('Bounded building source size mismatch');
    }
    const bytes = Uint8Array.from(payload);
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
