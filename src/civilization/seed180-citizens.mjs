import { openCombinedDunefluteCitizens } from './duneflute-citizen.mjs';
import { openCombinedFrostmugInnkeeper } from './frostmug-citizen.mjs';

export async function openCombinedSeed180Citizens(ports) {
  const opened = await Promise.allSettled([openCombinedFrostmugInnkeeper(ports), openCombinedDunefluteCitizens(ports)]);
  const active = opened.flatMap(result => result.status === 'fulfilled' && result.value ? [result.value] : []);
  if (!active.length || !ports.isCurrent()) return null;
  return {
    citizens: active.flatMap(settlement => settlement.citizens),
    observe() {
      for (const settlement of active) {
        const visit = settlement.observe();
        if (visit) return visit;
      }
      return null;
    },
    readCounter: active.find(settlement => settlement.readCounter)?.readCounter,
  };
}
