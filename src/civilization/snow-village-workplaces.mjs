import {openRimecroftFeedVenue} from './rimecroft-feed-commerce.mjs';
import { snowrootGrainStockPolicy } from '../age-of-discovery/commerce-settlement.mjs';
import { openBarnStockCommerce } from './barn-stock-commerce.mjs';
import { inspectVillageWorkplaces, openVillageWorkplaces } from './desert-village-workplaces.mjs';
import { originalRegionalInns } from './original-regional-inns.mjs';
import { originalSnowHearthWorkplaces } from './original-snow-hearth-workplaces.mjs';

// The source-version-bound room routes were derived on the original Snow geometry.
const contracts = [
  {
    key: "hearthfrost-winter-baths",
    canonicalId: "r1:bathhouse:snow:small:001",
    sourceVersion: "928dba3be2ebfef2b745b37d1b9118fbbf5c647567c8d0425d5ba7f110ab21aa",
    extents: {"x": 17, "z": 21},
    turns: 0,
    building: "Hearthfrost Winter Baths",
    displayName: "Hearthfrost Bath Attendant",
    occupation: "bath-attendant",
    routeOffset: [[8.5, 1, 4.5], [8.5, 1, 5.5], [8.5, 1, 6.5], [8.5, 1, 7.5], [8.5, 1, 8.5], [7.5, 1, 8.5], [6.5, 1, 8.5], [5.5, 1, 8.5], [5.5, 1, 9.5], [5.5, 1, 10.5], [5.5, 1, 11.5]],
    publicCell: [4, 1, 11],
    publicShift: 0,
    intents: {"travel": ["walk-to-warming-room", "return-to-snow-changing-room"], "rest": ["attend-warm-room", "attend-changing-room"]},
  },
  {
    key: "snowroot-provision-barn",
    canonicalId: "r1:farm-barn:snow:small:001",
    sourceVersion: "7b0cfe0ae6db3f2bdfe717ee2d57bc232e2f056636d3f4aa757815425c362703",
    extents: {"x": 17, "z": 21},
    turns: 0,
    building: "Snowroot Frostproof Provision Barn",
    displayName: "Snowroot Barn Worker",
    occupation: "barn-worker",
    routeOffset: [[5.5, 1, 11.5], [5.5, 1, 10.5], [5.5, 1, 9.5], [5.5, 1, 8.5], [6.5, 1, 8.5], [7.5, 1, 8.5], [8.5, 1, 8.5], [9.5, 1, 8.5], [9.5, 1, 7.5], [9.5, 1, 6.5], [9.5, 1, 5.5]],
    publicCell: [8, 1, 5],
    publicShift: 0,
    intents: {"travel": ["walk-to-sled-receiving", "return-to-grain-store"], "rest": ["attend-sled-receiving", "work-in-grain-store"]},
  },
  ...originalSnowHearthWorkplaces,
  ...originalRegionalInns.filter(({ canonicalId }) => canonicalId.split(':')[2] === 'snow'),
];

export const inspectSnowVillageWorkplaces = (world, plots) => inspectVillageWorkplaces(world, plots, contracts);

export async function openSnowVillageWorkplaces(ports, receipts) {
  const workplaces = await openVillageWorkplaces(ports, receipts, { biome: 'snow', contracts });
  if (!ports.isCurrent()) return null;
  const barn = workplaces.find(workplace => workplace.occupation === 'barn-worker');
  // Stock village rosters allow one farm-barn. Never replace an existing grain merchant.
  const feed=barn||ports.enableRimecroftFeed!==true?null:await openRimecroftFeedVenue(ports,receipts);
  if(!workplaces.length&&!feed)return null;
  const baths = workplaces.find(workplace => workplace.occupation === 'bath-attendant');
  const reception = workplaces.find(workplace => workplace.occupation === 'innkeeper');
  const original = barn && originalSnowHearthWorkplaces.find(({ canonicalId }) => canonicalId === barn.canonicalId);
  const key = original?.key ?? 'snowroot';
  const commerce = barn ? await openBarnStockCommerce(ports, receipts, barn, {
    label: original?.building ?? 'Snowroot Provision Barn', catalogRevision: 'civ:' + key + ':wares-v1',
    valuationRevision: 'adventure:ad5:' + key + '-v1', stockPolicyRevision: original?.stockPolicyRevision ?? snowrootGrainStockPolicy,
  }) : feed?.commerce??null;
  return ports.isCurrent() ? {
    citizens: [...workplaces.map(workplace => workplace.citizen),...(feed?[feed.citizen]:[])], commerce, reception,
    rimecroftFeed:feed?.feed,
    readWarmRoom: () => ports.canTrade?.() === true ? baths?.observe() ?? null : null,
  } : null;
}
