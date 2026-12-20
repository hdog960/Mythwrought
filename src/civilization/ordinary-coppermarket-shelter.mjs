import { settlementStageDigest } from './combined-settlement-region.mjs';
import { openStockMountedStableShelter, APPROVED_STOCK_STABLE_MANIFEST_SHA256 } from './sealed-mounted-stable-shelter.mjs';

const manifestUrl = new URL('../../assets/civilization/ordinary-desert-production/coppermarket-shelter.json', import.meta.url);
const sha = /^[0-9a-f]{64}$/;
const kind = 'mythwrought.stock-coppermarket-shelter.v1';
const site = 'civ:surface-v1:2131249359:6:5';
const seed = 2131249359;
const generator = 'mythwrought-world-ascension-v120';
const id = 'r1:stable:desert:medium:001';
const sourceVersion = '586794cc6570ca112d5a1cd1ca4cd78d9271b694dfa5fae8f025d3316875d81d';
const contractSha256 = 'efe223fab96000faa1338516134e6c76413477625db5bd5987746a7f9b4ba16e';
const placement = 'a8359c663b0cae34a158154d175a968c778852560bed901b63b3893af92a4eb9';
const paving = 'cf51085aef7fe4a6e00fd180d2e23ca8eb3605d2807828b5604dc417c9327ddc';
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const exactScope = scope => scope?.site === site && scope.seed === seed && scope.generator === generator;

/** Only the release owner's checked-in manifest pin can enable this stock entry. */
export async function openStockCoppermarketShelter({ world, location, indexedDB, storage, isCurrent, isReady }) {
  try {
    if (!sha.test(APPROVED_STOCK_STABLE_MANIFEST_SHA256 ?? '') || !exactScope(location?.scope) ||
        location.placementSha256 !== placement || location.pavedStageSha256 !== paving ||
        world?.seed !== seed || world.base?.generationProfile?.generator !== generator ||
        !isCurrent()) return null;
    const response = await fetch(manifestUrl);
    if (!response.ok) return null;
    const manifestText = await response.text();
    if (manifestText.length > 160000 ||
        await settlementStageDigest(manifestText) !== APPROVED_STOCK_STABLE_MANIFEST_SHA256) return null;
    const manifest = JSON.parse(manifestText);
    const { receipt, contract } = manifest;
    if (manifest.kind !== kind || !sha.test(manifest.prefabReceiptSha256 ?? '') ||
        receipt?.grantsAuthority !== false || receipt.role !== 'owned-animal-shelter' ||
        !exactScope(receipt.scope) || !same(receipt.pair, [placement, paving]) ||
        receipt.plot?.canonicalId !== id || receipt.plot.sourceVersion !== sourceVersion ||
        receipt.plot.turns !== 1 || !same(receipt.plot.origin, [4913, 11, 4165]) ||
        receipt.contractSha256 !== contractSha256 || contract?.canonicalId !== id ||
        contract.sourceVersion !== sourceVersion ||
        await settlementStageDigest(JSON.stringify(contract)) !== contractSha256 || !isCurrent()) return null;

    // This placement contract is local to the sealed shelter. It is never an ordinary catalog offer.
    const entry = { sourceVersion, biome: 'desert', settlements: ['town'], placement: contract };
    const catalog = { get: key => key === id ? entry : null };
    let opening, reader;
    return Object.freeze({
      start() {
        if (opening || !isCurrent() || !isReady()) return opening;
        opening = openStockMountedStableShelter({
          world, location, indexedDB, storage, catalog, isCurrent, manifestText,
        }).then(result => { if (isCurrent()) reader = result; });
        return opening;
      },
      read(mob, query) {
        return isCurrent() && isReady() ? reader?.(mob, query) ?? null : null;
      },
    });
  } catch { return null; }
}
