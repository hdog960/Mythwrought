import { openVillageWorkplaces } from './desert-village-workplaces.mjs';
import { originalBriarloopBath, originalWillowcrownBath } from './original-temperate-bathhouse.mjs';

// Exact Temperate originals whose stock attendant binding is placed natively in an ordinary Town.
// A later original joins this list only with its own exact row; Village baths are never read here.
export const originalTemperateTownBaths = Object.freeze([originalWillowcrownBath, originalBriarloopBath]);

const exactPlotFor = (plots, row) => {
  const matches = plots.filter(plot => plot?.canonicalId === row.canonicalId);
  const [plot] = matches;
  return matches.length === 1 && plot.sourceVersion === row.sourceVersion && plot.turns === row.turns ? plot : null;
};

// One exact placed plot per row, at the row's own turn, and a catalog row of the same version that admits it to Towns.
export function admittedTemperateTownBaths(plots, catalog, rows = originalTemperateTownBaths) {
  if (!Array.isArray(plots) || !plots.length || plots.some(plot => plot?.canonicalId?.split(':')[2] !== 'temperate')) return [];
  return rows.filter(row => {
    const entry = exactPlotFor(plots, row) ? catalog?.get?.(row.canonicalId) : null;
    return entry?.canonicalId === row.canonicalId && entry.sourceVersion === row.sourceVersion &&
      entry.category === 'bathhouse' && entry.biome === 'temperate' && entry.settlements?.includes('town') &&
      entry.placement?.canonicalId === row.canonicalId && entry.placement.sourceVersion === row.sourceVersion &&
      entry.placement.orientations?.includes(row.turns);
  });
}

export const mayHoldTemperateTownBath = plots =>
  Array.isArray(plots) && plots.some(plot => originalTemperateTownBaths.some(row => row.canonicalId === plot?.canonicalId));

// The shared Village workplace owner registers, saves and restores the attendant exactly as for a Village bath.
export async function openTemperateTownBaths(ports, receipts, plots, catalog, { workplaces = openVillageWorkplaces } = {}) {
  const rows = admittedTemperateTownBaths(plots, catalog);
  if (!rows.length) return [];
  const opened = await workplaces(ports, receipts, { biome: 'temperate', contracts: rows }).catch(() => []);
  return opened.filter(workplace => workplace?.occupation === 'bath-attendant' &&
    rows.some(row => row.canonicalId === workplace.canonicalId));
}
