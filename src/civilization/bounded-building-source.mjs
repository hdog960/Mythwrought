const versionPattern = /^[a-f0-9]{64}$/;
const gitPattern = /^[a-f0-9]{40}$/;
const decoder = new TextDecoder('utf-8', { fatal: true });

/** Read one verified producer output for createBuildingCatalog's loadSource port. */
export function createBoundedBuildingSource(manifest, { expectedBuilderHead, readBytes } = {}) {
  if (manifest?.schema !== 'mythwrought.bounded-builder-source.v1' ||
      !gitPattern.test(expectedBuilderHead ?? '') || manifest.builderHead !== expectedBuilderHead ||
      !Array.isArray(manifest.records) || typeof readBytes !== 'function') {
    throw new TypeError('Invalid bounded building source manifest');
  }
  const records = new Map();
  for (const record of manifest.records) {
    const { canonicalId, version, sourceBlob, sourcePath, sourceExport, producerId, bytes } = record;
    if (![canonicalId, sourcePath, sourceExport, producerId, version, sourceBlob].every(value => typeof value === 'string' && value.length > 0) ||
        records.has(canonicalId) || !versionPattern.test(version) || !gitPattern.test(sourceBlob) ||
        !Number.isSafeInteger(bytes) || bytes < 2 || bytes >= Number.MAX_SAFE_INTEGER) {
      throw new TypeError('Invalid bounded building source record');
    }
    records.set(canonicalId, Object.freeze({ ...record }));
  }
  return async source => {
    const record = records.get(source?.canonicalId);
    if (!record || source.sourceSelection !== 'bounded' || source.version !== record.version ||
        source.sourceBlob !== record.sourceBlob || source.sourcePath !== record.sourcePath ||
        source.sourceExport !== record.sourceExport || (source.producerId ?? source.canonicalId) !== record.producerId) {
      throw new Error('Bounded building source identity mismatch');
    }
    const payload = await readBytes(record.version + '.json', record.bytes);
    if (!(payload instanceof Uint8Array) || payload.byteLength !== record.bytes) {
      throw new Error('Bounded building source size mismatch');
    }
    const bytes = Uint8Array.from(payload);
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    const version = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
    if (version !== record.version) throw new Error('Bounded building source content mismatch');
    const blueprint = JSON.parse(decoder.decode(bytes));
    if (blueprint?.id !== record.producerId) throw new Error('Bounded building blueprint identity mismatch');
    return blueprint;
  };
}
