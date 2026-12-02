const BUILDING_SOURCE = /^src\/building-pool\/[a-z0-9-]+\/[a-z0-9-]+\.mjs$/;

/** Load only the requested producer module. The source index pins its Git blob. */
export async function loadInheritedBuilding(source) {
  if (!BUILDING_SOURCE.test(source.sourcePath) ||
      typeof source.sourceExport !== 'string') {
    throw new TypeError('Invalid inherited building producer reference');
  }

  const relativePath = '../' + source.sourcePath.slice('src/building-pool/'.length);
  const module = await import(relativePath);
  const build = module[source.sourceExport];
  if (typeof build !== 'function') {
    throw new TypeError(`Missing building producer ${source.sourceExport}`);
  }
  return build(source.canonicalId);
}
