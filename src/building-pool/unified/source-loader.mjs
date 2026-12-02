const BUILDING_SOURCE = /^src\/building-pool\/[a-z0-9-]+\/[a-z0-9-]+\.mjs$/;

/** Load only the requested producer module. The source index pins its Git blob. */
export async function loadInheritedBuilding(source) {
  if (!BUILDING_SOURCE.test(source.sourcePath) ||
      typeof source.sourceExport !== 'string') {
    throw new TypeError('Invalid inherited building producer reference');
  }

  const relativePath = '../' + source.sourcePath.slice('src/building-pool/'.length);
  const module = await import(relativePath);
  const producer = module[source.sourceExport];
  switch (source.sourceSelection ?? 'id') {
    case 'object':
      if (producer?.id === source.canonicalId) return producer;
      break;
    case 'array':
      if (Array.isArray(producer)) return producer.find(item => item.id === source.canonicalId);
      break;
    case 'cohort':
      if (typeof producer === 'function') {
        const result = producer();
        return Array.isArray(result) ? result.find(item => item.id === source.canonicalId) : result;
      }
      break;
    case 'effective':
      if (typeof producer === 'function') {
        const result = producer();
        const entry = Array.isArray(result) ? result.find(item => item.id === source.canonicalId) : result;
        if (entry?.id === source.canonicalId) return entry.effective;
      }
      break;
    case 'args':
      if (typeof producer === 'function' && Array.isArray(source.sourceArguments)) {
        return producer(...source.sourceArguments);
      }
      break;
    case 'id':
      if (typeof producer === 'function') return producer(source.canonicalId);
      break;
  }
  throw new TypeError(`Missing or unsupported building producer ${source.sourceExport}`);
}
