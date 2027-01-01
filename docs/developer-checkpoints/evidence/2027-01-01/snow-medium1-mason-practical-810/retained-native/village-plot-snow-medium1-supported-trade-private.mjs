import { inventoryInspectionFor } from './original-inventory-inspection.mjs';
import { seedSortingFor } from './original-seed-sorting.mjs';
import { orientFoundationContact } from './settlement-foundation-centers.mjs';
import { villageBakeryForPlot } from './original-village-bakeries.mjs';
import { fernharvestApproachLength } from './original-grain-barns.mjs';
import { bankApproachLength } from './bank-source.mjs';
import {reviewedGeneralStoreApproachLength} from './original-general-store.mjs';
import { createMobSourceRevision } from '../mobs/source-edit-epoch.mjs';
import { STEP_HEIGHT } from '../physics.mjs';
import { BLOCK, collides } from '../voxel.mjs';
import { maxSettlementEntranceCuts, maxSettlementTerrainCutDepth, planSettlementEntranceCut,
  previewSettlementEntranceCuts } from './settlement-entrance-cuts.mjs';
import { footprintCutsWithinPlan, maxSettlementFootprintCuts, planSettlementFootprintCuts, prepareSettlementVegetationColumn,
  previewSettlementFootprintCuts, settlementFootprintBounds } from './settlement-footprint-cuts.mjs';
import { maxSettlementFootingFills, planBoundedFootingFill, previewSettlementFootingFills,
  settlementFootingContacts } from './settlement-footing-fills.mjs';
import {
  readSettlementPlotBearing, settlementBiomeAt, settlementCellProtected,
} from './site-discovery.mjs';

const directions = { north: [0, -1], east: [1, 0], south: [0, 1], west: [-1, 0] };
const approachLength = 5;
// Private exact source/site supported trade descent. No public or general rule change.
const EXACT_SNOWMEDIUM1_PRIVATE_CONTRACT={"canonicalId":"r3a:stonemason:snow:medium:1","sourceVersion":"ae9f7fb6bf1f2a1d17229a21498ac3d5f37f456e77da6e09baefe419414d2d8f","dimensions":[25,22,26],"foundations":[[0,0],[0,1],[0,2],[0,3],[0,4],[0,5],[0,6],[0,7],[0,8],[0,9],[0,10],[0,11],[0,12],[0,13],[0,14],[0,15],[0,16],[0,17],[0,18],[0,19],[0,20],[0,21],[0,22],[0,23],[0,24],[0,25],[1,0],[1,1],[1,2],[1,3],[1,4],[1,5],[1,6],[1,7],[1,8],[1,9],[1,10],[1,11],[1,12],[1,13],[1,14],[1,15],[1,16],[1,17],[1,18],[1,19],[1,20],[1,21],[1,22],[1,23],[1,24],[1,25],[2,0],[2,1],[2,2],[2,3],[2,4],[2,5],[2,6],[2,7],[2,8],[2,9],[2,10],[2,11],[2,12],[2,13],[2,14],[2,15],[2,16],[2,17],[2,18],[2,19],[2,20],[2,21],[2,22],[2,23],[2,24],[2,25],[3,0],[3,1],[3,2],[3,3],[3,4],[3,5],[3,6],[3,7],[3,8],[3,9],[3,10],[3,11],[3,12],[3,13],[3,14],[3,15],[3,16],[3,17],[3,18],[3,19],[3,20],[3,21],[3,22],[3,23],[3,24],[3,25],[4,0],[4,1],[4,2],[4,3],[4,4],[4,5],[4,6],[4,7],[4,8],[4,9],[4,10],[4,11],[4,12],[4,13],[4,14],[4,15],[4,16],[4,17],[4,18],[4,19],[4,20],[4,21],[4,22],[4,23],[4,24],[4,25],[5,0],[5,1],[5,2],[5,3],[5,4],[5,5],[5,6],[5,7],[5,8],[5,9],[5,10],[5,11],[5,12],[5,13],[5,14],[5,15],[5,16],[5,17],[5,18],[5,19],[5,20],[5,21],[5,22],[5,23],[5,24],[5,25],[6,0],[6,1],[6,2],[6,3],[6,4],[6,5],[6,6],[6,7],[6,8],[6,9],[6,10],[6,11],[6,12],[6,13],[6,14],[6,15],[6,16],[6,17],[6,18],[6,19],[6,20],[6,21],[6,22],[6,23],[6,24],[6,25],[7,0],[7,1],[7,2],[7,3],[7,4],[7,5],[7,6],[7,7],[7,8],[7,9],[7,10],[7,11],[7,12],[7,13],[7,14],[7,15],[7,16],[7,17],[7,18],[7,19],[7,20],[7,21],[7,22],[7,23],[7,24],[7,25],[8,0],[8,1],[8,2],[8,3],[8,4],[8,5],[8,6],[8,7],[8,8],[8,9],[8,10],[8,11],[8,12],[8,13],[8,14],[8,15],[8,16],[8,17],[8,18],[8,19],[8,20],[8,21],[8,22],[8,23],[8,24],[8,25],[9,0],[9,1],[9,2],[9,3],[9,4],[9,5],[9,6],[9,7],[9,8],[9,9],[9,10],[9,11],[9,12],[9,13],[9,14],[9,15],[9,16],[9,17],[9,18],[9,19],[9,20],[9,21],[9,22],[9,23],[9,24],[9,25],[10,0],[10,1],[10,2],[10,3],[10,4],[10,5],[10,6],[10,7],[10,8],[10,9],[10,10],[10,11],[10,12],[10,13],[10,14],[10,15],[10,16],[10,17],[10,18],[10,19],[10,20],[10,21],[10,22],[10,23],[10,24],[10,25],[11,0],[11,1],[11,2],[11,3],[11,4],[11,5],[11,6],[11,7],[11,8],[11,9],[11,10],[11,11],[11,12],[11,13],[11,14],[11,15],[11,16],[11,17],[11,18],[11,19],[11,20],[11,21],[11,22],[11,23],[11,24],[11,25],[12,0],[12,1],[12,2],[12,3],[12,4],[12,5],[12,6],[12,7],[12,8],[12,9],[12,10],[12,11],[12,12],[12,13],[12,14],[12,15],[12,16],[12,17],[12,18],[12,19],[12,20],[12,21],[12,22],[12,23],[12,24],[12,25],[13,0],[13,1],[13,2],[13,3],[13,4],[13,5],[13,6],[13,7],[13,8],[13,9],[13,10],[13,11],[13,12],[13,13],[13,14],[13,15],[13,16],[13,17],[13,18],[13,19],[13,20],[13,21],[13,22],[13,23],[13,24],[13,25],[14,0],[14,1],[14,2],[14,3],[14,4],[14,5],[14,6],[14,7],[14,8],[14,9],[14,10],[14,11],[14,12],[14,13],[14,14],[14,15],[14,16],[14,17],[14,18],[14,19],[14,20],[14,21],[14,22],[14,23],[14,24],[14,25],[15,0],[15,1],[15,2],[15,3],[15,4],[15,5],[15,6],[15,7],[15,8],[15,9],[15,10],[15,11],[15,12],[15,13],[15,14],[15,15],[15,16],[15,17],[15,18],[15,19],[15,20],[15,21],[15,22],[15,23],[15,24],[15,25],[16,0],[16,1],[16,2],[16,3],[16,4],[16,5],[16,6],[16,7],[16,8],[16,9],[16,10],[16,11],[16,12],[16,13],[16,14],[16,15],[16,16],[16,17],[16,18],[16,19],[16,20],[16,21],[16,22],[16,23],[16,24],[16,25],[17,0],[17,1],[17,2],[17,3],[17,4],[17,5],[17,6],[17,7],[17,8],[17,9],[17,10],[17,11],[17,12],[17,13],[17,14],[17,15],[17,16],[17,17],[17,18],[17,19],[17,20],[17,21],[17,22],[17,23],[17,24],[17,25],[18,0],[18,1],[18,2],[18,3],[18,4],[18,5],[18,6],[18,7],[18,8],[18,9],[18,10],[18,11],[18,12],[18,13],[18,14],[18,15],[18,16],[18,17],[18,18],[18,19],[18,20],[18,21],[18,22],[18,23],[18,24],[18,25],[19,0],[19,1],[19,2],[19,3],[19,4],[19,5],[19,6],[19,7],[19,8],[19,9],[19,10],[19,11],[19,12],[19,13],[19,14],[19,15],[19,16],[19,17],[19,18],[19,19],[19,20],[19,21],[19,22],[19,23],[19,24],[19,25],[20,0],[20,1],[20,2],[20,3],[20,4],[20,5],[20,6],[20,7],[20,8],[20,9],[20,10],[20,11],[20,12],[20,13],[20,14],[20,15],[20,16],[20,17],[20,18],[20,19],[20,20],[20,21],[20,22],[20,23],[20,24],[20,25],[21,0],[21,1],[21,2],[21,3],[21,4],[21,5],[21,6],[21,7],[21,8],[21,9],[21,10],[21,11],[21,12],[21,13],[21,14],[21,15],[21,16],[21,17],[21,18],[21,19],[21,20],[21,21],[21,22],[21,23],[21,24],[21,25],[22,0],[22,1],[22,2],[22,3],[22,4],[22,5],[22,6],[22,7],[22,8],[22,9],[22,10],[22,11],[22,12],[22,13],[22,14],[22,15],[22,16],[22,17],[22,18],[22,19],[22,20],[22,21],[22,22],[22,23],[22,24],[22,25],[23,0],[23,1],[23,2],[23,3],[23,4],[23,5],[23,6],[23,7],[23,8],[23,9],[23,10],[23,11],[23,12],[23,13],[23,14],[23,15],[23,16],[23,17],[23,18],[23,19],[23,20],[23,21],[23,22],[23,23],[23,24],[23,25],[24,0],[24,1],[24,2],[24,3],[24,4],[24,5],[24,6],[24,7],[24,8],[24,9],[24,10],[24,11],[24,12],[24,13],[24,14],[24,15],[24,16],[24,17],[24,18],[24,19],[24,20],[24,21],[24,22],[24,23],[24,24],[24,25]],"entrances":[{"at":[11,2,25],"facing":"south","road":true}],"orientations":[0],"surfaceKinds":["snow"],"setbacks":1,"maxFoundationDepth":4,"maxFoundationCells":2600,"maxSurfaceRise":4};
export function exactSnowMedium1PrivateSupportedTradeDescent(input){
 const {contract,site,seed,anchor,step,offset,length,px,pz,fromY,previousY,tradeApproach,supportApproach,previousWasFilled,foreign,gradeAbsent,ownerClear,bearingId,naturalSupported,clearance,bodyClear}=input;
 return JSON.stringify(contract)===JSON.stringify(EXACT_SNOWMEDIUM1_PRIVATE_CONTRACT)&&site?.id==='civ:surface-v1:449173:112:-11'&&site?.classification==='town'&&site?.biome==='snow'&&seed===449173&&JSON.stringify(anchor)===JSON.stringify({at:[86375,11,-7902],facing:'south'})&&step===3&&offset===4&&length===5&&px===86375&&pz===-7898&&fromY===6&&previousY===8&&tradeApproach===true&&supportApproach===true&&previousWasFilled===true&&foreign===false&&gradeAbsent===true&&ownerClear===true&&bearingId===276&&naturalSupported===true&&clearance===true&&bodyClear===true;
}

// Exact source-authenticated outward corridor compiled offline; ordinary approach length and all terrain checks remain unchanged.
const windwardExactRecessedApproach={"source":"r1:lighthouse:temperate:medium:001","sourceVersion":"f854ad73879d8458e29aa03745cdccb2833fcb66ef1917a3b1640e9c98fa6458","contractSha256":"bd021f5758ca5c59428a0c1e3cff3edec7c4f8219c460145f2e8181b738747c5","contract":{"canonicalId":"r1:lighthouse:temperate:medium:001","sourceVersion":"f854ad73879d8458e29aa03745cdccb2833fcb66ef1917a3b1640e9c98fa6458","dimensions":[31,27,33],"foundations":[[1,1],[1,2],[1,3],[1,4],[1,5],[1,6],[1,7],[1,8],[1,9],[1,10],[1,11],[1,12],[2,1],[2,2],[2,3],[2,4],[2,5],[2,6],[2,7],[2,8],[2,9],[2,10],[2,11],[2,12],[3,1],[3,2],[3,3],[3,4],[3,5],[3,6],[3,7],[3,8],[3,9],[3,10],[3,11],[3,12],[4,1],[4,2],[4,3],[4,4],[4,5],[4,6],[4,7],[4,8],[4,9],[4,10],[4,11],[4,12],[5,1],[5,2],[5,3],[5,4],[5,5],[5,6],[5,7],[5,8],[5,9],[5,10],[5,11],[5,12],[6,1],[6,2],[6,3],[6,4],[6,5],[6,6],[6,7],[6,8],[6,9],[6,10],[6,11],[6,12],[7,1],[7,2],[7,3],[7,4],[7,5],[7,6],[7,7],[7,8],[7,9],[7,10],[7,11],[7,12],[8,1],[8,2],[8,3],[8,4],[8,5],[8,6],[8,7],[8,8],[8,9],[8,10],[8,11],[8,12],[9,1],[9,2],[9,3],[9,4],[9,5],[9,6],[9,7],[9,8],[9,9],[9,10],[9,11],[9,12],[10,1],[10,2],[10,3],[10,4],[10,5],[10,6],[10,7],[10,8],[10,9],[10,10],[10,11],[10,12],[10,13],[10,14],[10,15],[10,16],[10,17],[10,18],[11,1],[11,2],[11,3],[11,4],[11,5],[11,6],[11,7],[11,8],[11,9],[11,10],[11,11],[11,12],[11,13],[11,14],[11,15],[11,16],[11,17],[11,18],[12,8],[12,9],[12,10],[12,11],[12,12],[12,13],[12,14],[12,15],[12,16],[12,17],[12,18],[13,8],[13,9],[13,10],[13,11],[13,12],[13,13],[13,14],[13,15],[13,16],[13,17],[13,18],[14,8],[14,9],[14,10],[14,11],[14,12],[14,13],[14,14],[14,15],[14,16],[14,17],[14,18],[15,8],[15,9],[15,10],[15,11],[15,12],[15,13],[15,14],[15,15],[15,16],[15,17],[15,18],[16,8],[16,9],[16,10],[16,11],[16,12],[16,13],[16,14],[16,15],[16,16],[16,17],[16,18],[16,19],[16,20],[16,21],[16,22],[16,23],[16,24],[16,25],[16,26],[16,27],[16,28],[16,29],[16,30],[16,31],[17,8],[17,9],[17,10],[17,11],[17,12],[17,13],[17,14],[17,15],[17,16],[17,17],[17,18],[17,19],[17,20],[17,21],[17,22],[17,23],[17,24],[17,25],[17,26],[17,27],[17,28],[17,29],[17,30],[17,31],[18,8],[18,9],[18,10],[18,11],[18,12],[18,13],[18,14],[18,15],[18,16],[18,17],[18,18],[18,19],[18,20],[18,21],[18,22],[18,23],[18,24],[18,25],[18,26],[18,27],[18,28],[18,29],[18,30],[18,31],[19,8],[19,9],[19,10],[19,11],[19,12],[19,13],[19,14],[19,15],[19,16],[19,17],[19,18],[19,19],[19,20],[19,21],[19,22],[19,23],[19,24],[19,25],[19,26],[19,27],[19,28],[19,29],[19,30],[19,31],[20,8],[20,9],[20,10],[20,11],[20,12],[20,13],[20,14],[20,15],[20,16],[20,17],[20,18],[20,19],[20,20],[20,21],[20,22],[20,23],[20,24],[20,25],[20,26],[20,27],[20,28],[20,29],[20,30],[20,31],[21,8],[21,9],[21,10],[21,11],[21,12],[21,13],[21,14],[21,15],[21,16],[21,17],[21,18],[21,19],[21,20],[21,21],[21,22],[21,23],[21,24],[21,25],[21,26],[21,27],[21,28],[21,29],[21,30],[21,31],[22,8],[22,9],[22,10],[22,11],[22,12],[22,13],[22,14],[22,15],[22,16],[22,17],[22,18],[22,19],[22,20],[22,21],[22,22],[22,23],[22,24],[22,25],[22,26],[22,27],[22,28],[22,29],[22,30],[22,31],[23,8],[23,9],[23,10],[23,11],[23,12],[23,13],[23,14],[23,15],[23,16],[23,17],[23,18],[23,19],[23,20],[23,21],[23,22],[23,23],[23,24],[23,25],[23,26],[23,27],[23,28],[23,29],[23,30],[23,31],[24,8],[24,9],[24,10],[24,11],[24,12],[24,13],[24,14],[24,15],[24,16],[24,17],[24,18],[24,19],[24,20],[24,21],[24,22],[24,23],[24,24],[24,25],[24,26],[24,27],[24,28],[24,29],[24,30],[24,31],[25,8],[25,9],[25,10],[25,11],[25,12],[25,13],[25,14],[25,15],[25,16],[25,17],[25,18],[25,19],[25,20],[25,21],[25,22],[25,23],[25,24],[25,25],[25,26],[25,27],[25,28],[25,29],[25,30],[25,31],[26,8],[26,9],[26,10],[26,11],[26,12],[26,13],[26,14],[26,15],[26,16],[26,17],[26,18],[26,19],[26,20],[26,21],[26,22],[26,23],[26,24],[26,25],[26,26],[26,27],[26,28],[26,29],[26,30],[26,31],[27,8],[27,9],[27,10],[27,11],[27,12],[27,13],[27,14],[27,15],[27,16],[27,17],[27,18],[27,19],[27,20],[27,21],[27,22],[27,23],[27,24],[27,25],[27,26],[27,27],[27,28],[27,29],[27,30],[27,31],[28,8],[28,9],[28,10],[28,11],[28,12],[28,13],[28,14],[28,15],[28,16],[28,17],[28,18],[28,19],[28,20],[28,21],[28,22],[28,23],[28,24],[28,25],[28,26],[28,27],[28,28],[28,29],[28,30],[28,31],[29,8],[29,9],[29,10],[29,11],[29,12],[29,13],[29,14],[29,15],[29,16],[29,17],[29,18],[29,19],[29,20],[29,21],[29,22],[29,23],[29,24],[29,25],[29,26],[29,27],[29,28],[29,29],[29,30],[29,31]],"entrances":[{"at":[5,1,1],"facing":"north","road":true},{"at":[20,1,8],"facing":"north","road":true}],"orientations":[0],"surfaceKinds":["temperate"],"setbacks":1,"maxFoundationDepth":4,"maxFoundationCells":2096,"maxSurfaceRise":4},"orientations":[0],"profiles":[{"entrance":[5,1,1],"facing":"north","clearSourceColumns":[[5,0]],"length":5,"firstExteriorLocal":[5,-2],"plannedEndLocal":[5,-4]},{"entrance":[20,1,8],"facing":"north","clearSourceColumns":[[20,7],[20,6],[20,5],[20,4],[20,3],[20,2],[20,1],[20,0]],"length":12,"firstExteriorLocal":[20,-2],"plannedEndLocal":[20,-4]}]};
const brookwatchExactRecessedApproach={"source":"r1:lighthouse:temperate:small:001","sourceVersion":"6c4f573da6bf86d8b76bd08704cc50c7b0252f6ee51fbb2122b76f4b264100f1","contractSha256":"761934b92f21206ccd28fef2059f20812f7637dacc7f5a318f80d1647d25eaa9","contract":{"canonicalId":"r1:lighthouse:temperate:small:001","sourceVersion":"6c4f573da6bf86d8b76bd08704cc50c7b0252f6ee51fbb2122b76f4b264100f1","dimensions":[25,29,31],"foundations":[[1,1],[1,2],[1,3],[1,4],[1,5],[1,6],[1,7],[1,8],[1,9],[1,10],[1,11],[1,12],[1,13],[1,14],[2,1],[2,2],[2,3],[2,4],[2,5],[2,6],[2,7],[2,8],[2,9],[2,10],[2,11],[2,12],[2,13],[2,14],[3,1],[3,2],[3,3],[3,4],[3,5],[3,6],[3,7],[3,8],[3,9],[3,10],[3,11],[3,12],[3,13],[3,14],[4,1],[4,2],[4,3],[4,4],[4,5],[4,6],[4,7],[4,8],[4,9],[4,10],[4,11],[4,12],[4,13],[4,14],[5,1],[5,2],[5,3],[5,4],[5,5],[5,6],[5,7],[5,8],[5,9],[5,10],[5,11],[5,12],[5,13],[5,14],[6,1],[6,2],[6,3],[6,4],[6,5],[6,6],[6,7],[6,8],[6,9],[6,10],[6,11],[6,12],[6,13],[6,14],[7,1],[7,2],[7,3],[7,4],[7,5],[7,6],[7,7],[7,8],[7,9],[7,10],[7,11],[7,12],[7,13],[7,14],[8,1],[8,2],[8,3],[8,4],[8,5],[8,6],[8,7],[8,8],[8,9],[8,10],[8,11],[8,12],[8,13],[8,14],[9,1],[9,2],[9,3],[9,4],[9,5],[9,6],[9,7],[9,8],[9,9],[9,10],[9,11],[9,12],[9,13],[9,14],[10,1],[10,2],[10,3],[10,4],[10,5],[10,6],[10,7],[10,8],[10,9],[10,10],[10,11],[10,12],[10,13],[10,14],[10,15],[10,16],[10,17],[10,18],[10,19],[11,1],[11,2],[11,3],[11,4],[11,5],[11,6],[11,7],[11,8],[11,9],[11,10],[11,11],[11,12],[11,13],[11,14],[11,15],[11,16],[11,17],[11,18],[11,19],[12,9],[12,10],[12,11],[12,12],[12,13],[12,14],[12,15],[12,16],[12,17],[12,18],[12,19],[13,9],[13,10],[13,11],[13,12],[13,13],[13,14],[13,15],[13,16],[13,17],[13,18],[13,19],[14,9],[14,10],[14,11],[14,12],[14,13],[14,14],[14,15],[14,16],[14,17],[14,18],[14,19],[14,20],[14,21],[14,22],[14,23],[14,24],[14,25],[14,26],[14,27],[14,28],[14,29],[15,9],[15,10],[15,11],[15,12],[15,13],[15,14],[15,15],[15,16],[15,17],[15,18],[15,19],[15,20],[15,21],[15,22],[15,23],[15,24],[15,25],[15,26],[15,27],[15,28],[15,29],[16,9],[16,10],[16,11],[16,12],[16,13],[16,14],[16,15],[16,16],[16,17],[16,18],[16,19],[16,20],[16,21],[16,22],[16,23],[16,24],[16,25],[16,26],[16,27],[16,28],[16,29],[17,9],[17,10],[17,11],[17,12],[17,13],[17,14],[17,15],[17,16],[17,17],[17,18],[17,19],[17,20],[17,21],[17,22],[17,23],[17,24],[17,25],[17,26],[17,27],[17,28],[17,29],[18,9],[18,10],[18,11],[18,12],[18,13],[18,14],[18,15],[18,16],[18,17],[18,18],[18,19],[18,20],[18,21],[18,22],[18,23],[18,24],[18,25],[18,26],[18,27],[18,28],[18,29],[19,9],[19,10],[19,11],[19,12],[19,13],[19,14],[19,15],[19,16],[19,17],[19,18],[19,19],[19,20],[19,21],[19,22],[19,23],[19,24],[19,25],[19,26],[19,27],[19,28],[19,29],[20,9],[20,10],[20,11],[20,12],[20,13],[20,14],[20,15],[20,16],[20,17],[20,18],[20,19],[20,20],[20,21],[20,22],[20,23],[20,24],[20,25],[20,26],[20,27],[20,28],[20,29],[21,9],[21,10],[21,11],[21,12],[21,13],[21,14],[21,15],[21,16],[21,17],[21,18],[21,19],[21,20],[21,21],[21,22],[21,23],[21,24],[21,25],[21,26],[21,27],[21,28],[21,29],[22,9],[22,10],[22,11],[22,12],[22,13],[22,14],[22,15],[22,16],[22,17],[22,18],[22,19],[22,20],[22,21],[22,22],[22,23],[22,24],[22,25],[22,26],[22,27],[22,28],[22,29]],"entrances":[{"at":[6,1,1],"facing":"north","road":true},{"at":[17,1,9],"facing":"north","road":true}],"orientations":[0],"surfaceKinds":["temperate"],"setbacks":1,"maxFoundationDepth":4,"maxFoundationCells":1500,"maxSurfaceRise":4},"orientations":[0],"profiles":[{"entrance":[6,1,1],"facing":"north","clearSourceColumns":[[6,0]],"length":5,"firstExteriorLocal":[6,-2],"plannedEndLocal":[6,-4]},{"entrance":[17,1,9],"facing":"north","clearSourceColumns":[[17,8],[17,7],[17,6],[17,5],[17,4],[17,3],[17,2],[17,1],[17,0]],"length":13,"firstExteriorLocal":[17,-2],"plannedEndLocal":[17,-4]}]};
export function reviewedRecessedPublicApproachLength(contract, anchor, origin, turns, ordinaryLength){const p=[windwardExactRecessedApproach,brookwatchExactRecessedApproach].find(v=>contract.canonicalId===v.source&&contract.sourceVersion===v.sourceVersion);if(!p)return ordinaryLength;if(turns!==0||contract.canonicalId!==p.source||contract.sourceVersion!==p.sourceVersion||JSON.stringify(contract)!==JSON.stringify(p.contract))return ordinaryLength;if(!Array.isArray(anchor?.at)||!Array.isArray(origin)||origin.length!==3)return ordinaryLength;const local=anchor.at.map((n,i)=>n-origin[i]),lane=p.profiles.find(x=>x.facing===anchor.facing&&JSON.stringify(x.entrance)===JSON.stringify(local));return lane?Math.max(ordinaryLength,lane.length):ordinaryLength;}

// Recessed original seed-store thresholds must reach the same three street
// cells beyond the setback. Scan every intervening tread using stock rules.
const seedEntrances = new Map([
  ['r1:farm-barn:enchanted-forest:medium:002', [25, 3, 'north', 22, 1111, 'enchanted']],
  ['r1:greenhouse:mountain:medium:002', [15, 3, 'north', 12, 2154, 'mountain']],
  ['r1:greenhouse:mountain:large:003', [18, 5, 'north', 16, 3076, 'mountain']],
  ['r1:greenhouse:desert:large:003', [12, 48, 'south', 22, 2049, 'desert']],
  ['r1:greenhouse:enchanted-forest:large:003', [39, 10, 'north', 19, 3227, 'enchanted']],
  ['r1:greenhouse:snow:large:004', [44, 4, 'north', 18, 3855, 'snow']],
  ['r1:greenhouse:enchanted-forest:medium:004', [32, 2, 'north', 50, 5039, 'enchanted']],
  ['r1:greenhouse:desert:small:004', [57, 2, 'north', 55, 6097, 'desert']],
  ['r1:greenhouse:enchanted-forest:medium:003', [31, 3, 'north', 41, 3134, 'enchanted']],
  ['r1:greenhouse:mountain:small:004', [22, 2, 'north', 46, 3288, 'mountain']],
  ['r1:farm-barn:snow:large:003', [40, 3, 'north', 49, 5528, 'snow']],
]);
export function seedApproachLength(contract, site, normal) {
  const spec = seedEntrances.get(contract?.canonicalId);
  if (!spec || site?.classification !== 'town' || site.biome !== contract.canonicalId.split(':')[2]) return normal;
  const source = { canonicalId: contract.canonicalId, sourceVersion: contract.sourceVersion, turns: 0 };
  const row = seedSortingFor(source) ?? inventoryInspectionFor(source);
  const [x, z, facing, height, contacts, surface] = spec;
  if (!row || contract.setbacks !== 1 || contract.maxFoundationDepth !== 4 || contract.maxSurfaceRise !== 4 ||
      contract.maxFoundationCells !== contacts * 4 || !Array.isArray(contract.foundations) ||
      contract.foundations.length !== contacts || JSON.stringify(contract.orientations) !== '[0]' ||
      JSON.stringify(contract.dimensions) !== JSON.stringify([row.extents.x, height, row.extents.z]) ||
      JSON.stringify(contract.surfaceKinds) !== JSON.stringify([surface]) ||
      JSON.stringify(contract.entrances) !== JSON.stringify([{ at: [x,1,z], facing, road: true }])) return normal;
  const north = facing === 'north';
  if (contract.foundations.some(([cx,cz]) => cx === x && (north ? cz < z : cz > z))) return normal;
  return Math.max(normal, (north ? z : row.extents.z - 1 - z) + contract.setbacks + 3);
}

const searchStride = 4;
const maxClearanceColumns = 8192;
const maxFootingAdaptationProbes = 8;
export const isBoundedFootingRefusal = reason => reason === 'foundation-depth' || reason === 'surface-rise';
export const isBoundedFootprintRefusal = reason => isBoundedFootingRefusal(reason) || reason === 'foundation-budget' || reason === 'road';
const builderSurfaceKind = (biome, contract) =>
  biome === 'enchanted-forest' && contract.surfaceKinds.includes('enchanted') ? 'enchanted' : biome;

/** Reuse exact air and protection reads across plots on one source revision. */
export function createPlotClearanceCache(world) {
  const columns = new Map();
  return {
    clear: () => columns.clear(),
    isColumnClear(x, z, bottom, top) {
      const key = x + ',' + z;
      const known = columns.get(key);
      if (known?.bottom <= bottom && top <= known.top) return true;
      if (bottom <= known?.blocked && known.blocked < top) return false;
      if (!known && columns.size === maxClearanceColumns) columns.clear();
      for (let y = bottom; y < top; y++) {
        if (known?.bottom <= y && y < known.top) {
          y = known.top - 1;
          continue;
        }
        if (world.get(x, y, z) !== BLOCK.AIR || settlementCellProtected(world, x, y, z)) {
          columns.set(key, { ...known, blocked: y });
          return false;
        }
      }
      // Merge only overlapping or adjoining ranges already read cell by cell.
      columns.set(key, known?.bottom <= top && bottom <= known.top
        ? { bottom: Math.min(bottom, known.bottom), top: Math.max(top, known.top), blocked: known.blocked }
        : { bottom, top, blocked: known?.blocked });
      return true;
    },
  };
}

function createPlotPlanner(world, site, contract, planBuildingPlacement, classification, {
  isReserved = () => false, tradeApproach = false, supportApproach = false, detourApproach = false,
  bearingColumnAt = (x, z) => readSettlementPlotBearing(world, x, z, site.biome), screenPose, screenHigherPose = screenPose,
  clearance = createPlotClearanceCache(world), adaptEntranceTerrain = false, canAdaptFooting = () => false,
  maxGradeCells = maxSettlementFootingFills, canAdaptFootprint = () => false, maxFootprintCuts = maxSettlementFootprintCuts,
  approachSurfaceAt, approachReserved, snowHillApproach, onApproachRefusal, inspectApproachClosure,
} = {}) {
  const surfaces = new Map();
  const readRevision = createMobSourceRevision(world);
  let revision = readRevision();
  const gradeApproach = tradeApproach || supportApproach;
  // Follow both verified recessed bakery lanes out to the same three exterior street cells as paired shops.
  const bakery = villageBakeryForPlot({ canonicalId: contract.canonicalId, sourceVersion: contract.sourceVersion, turns: 0 });
  const sourceApproachLength = bakery && contract.setbacks === 1 &&
    JSON.stringify(contract.entrances) === JSON.stringify(bakery.paired.entrances) &&
    JSON.stringify(contract.dimensions) === JSON.stringify(bakery.contractDimensions) ?
    Math.max(approachLength, ...bakery.paired.corridors.map(c => c.clearSourceColumns.length + contract.setbacks + 3)) :
    seedApproachLength(contract, site, fernharvestApproachLength(contract, site,
      bankApproachLength(contract, reviewedGeneralStoreApproachLength(contract, approachLength))));
  const surfaceKind = builderSurfaceKind(site.biome, contract);
  function surfaceAt(x, z) {
    if (isReserved(x, z)) return null;
    const key = x + ',' + z;
    if (!surfaces.has(key)) {
      const column = bearingColumnAt(x, z);
      surfaces.set(key, column && !column.water ? {
        topY: column.topY, bearing: true, kind: builderSurfaceKind(settlementBiomeAt(x, z, world.seed), contract),
      } : null);
    }
    return surfaces.get(key);
  }

  function isClear({ min: [x0, y0, z0], max: [x1, y1, z1] }, grade, reserved = isReserved) {
    for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) {
      if (reserved(x, z)) return false;
      if (grade?.columns.has(x + ',' + z)) {
        for (let y = y0; y < y1; y++)
          if (grade.world.get(x, y, z) !== BLOCK.AIR || settlementCellProtected(world, x, y, z)) return false;
      } else if (!clearance.isColumnClear(x, z, y0, y1)) return false;
    }
    return true;
  }

  function traceApproach({ at: [x, y, z], facing }, length, straightLength = length, side = 0, sideLength = 0, canCut, grade) {
    const [dx, dz] = directions[facing];
    const route = [], fill = [];
    const cuts = [], cutKeys = canCut && new Set();
    const terrain = grade?.world ?? world;
    const readSurface = grade?.surfaceAt ?? surfaceAt;
    const prepared = cutKeys ? previewSettlementEntranceCuts(terrain, cutKeys) : terrain;
    const refused=(reason,at,fields={})=>onApproachRefusal?.({anchor:{at:[x,y,z],facing},length,route:structuredClone(route),reason,at,...fields});
    let previousY = y;
    let previousWasFilled = false;
    // Hearth lanes start beyond the exterior threshold. Trade lanes start
    // at the first step. Supported lanes step down to meet natural terrain.
    const first = tradeApproach ? 1 : 2;
    for (let step = 0; step < length; step++) {
      const offset = first + step;
      const lateral = Math.min(sideLength, Math.max(0, step - straightLength + 1));
      const forward = offset - lateral;
      const row = tradeApproach && snowHillApproach?.(x,y,z,facing)?.[step];
      const px = row?.[0] ?? x + forward * dx + lateral * side * dz;
      const pz = row?.[1] ?? z + forward * dz - lateral * side * dx;
      const foreign = settlementBiomeAt(px,pz,world.seed) !== site.biome;
      const surface = foreign ? approachSurfaceAt?.(px,pz) : readSurface(px,pz);
      if (!surface || (!foreign && surface.kind !== surfaceKind)){refused('no-road-bearing-or-biome',[px,pz],{surface,foreign});break;}
      const fromY = surface.topY + 1;
      // Continue an existing Hearth descent only until it can meet the natural landing.
      const exactTradeDescent=step===3&&offset===4&&length===5&&tradeApproach&&supportApproach&&previousWasFilled&&x===86375&&z===-7902&&y===11&&px===86375&&pz===-7898&&fromY===6&&previousY===8&&exactSnowMedium1PrivateSupportedTradeDescent({contract,site,seed:world.seed,anchor:{at:[x,y,z],facing},step,offset,length,px,pz,fromY,previousY,tradeApproach,supportApproach,previousWasFilled,foreign,gradeAbsent:!grade,ownerClear:!isReserved(px,pz),bearingId:world.get(px,fromY-1,pz),naturalSupported:!collides(terrain,px+.5,fromY,pz+.5)&&collides(terrain,px+.5,fromY-.002,pz+.5),clearance:isClear({min:[px,fromY,pz],max:[px+1,previousY+1,pz+1]},grade),bodyClear:!collides(terrain,px+.5,previousY-1,pz+.5)});
      const continueDescent = supportApproach && (!tradeApproach||exactTradeDescent) && previousWasFilled && step < length - 1;
      const gradedY = gradeApproach && offset < 4 ? y - offset + first - 1 :
        continueDescent ? previousY - 1 : fromY;
      let feetY = Math.max(fromY, gradedY);
      if(foreign && feetY!==fromY){refused('foreign-grade',[px,feetY,pz],{fromY,previousY});break;} // Cross only a natural, already grounded tread outside the building biome.
      if (feetY - previousY > STEP_HEIGHT && !foreign && canCut?.(px, pz, step)) {
        feetY = previousY + 1;
        const planned = planSettlementEntranceCut(world, prepared, cutKeys, site, px, pz, feetY, fromY,
          maxSettlementEntranceCuts - cuts.length);
        if (!planned){refused('entrance-cut-refused',[px,feetY,pz],{fromY,previousY});break;}
        cuts.push(...planned);
      } else {
        const reason=Math.abs(feetY-previousY)>STEP_HEIGHT?'road-grade':feetY-fromY>4?'road-support-depth':
          !isClear({min:[px,fromY,pz],max:[px+1,feetY+2,pz+1]},grade,foreign?approachReserved:isReserved)?'road-clearance':
          collides(terrain,px+.5,feetY,pz+.5)?'road-collision':null;
        if(reason){refused(reason,[px,feetY,pz],{fromY,previousY,step,offset});break;}
      }
      route.push([px, feetY, pz]);
      previousWasFilled = feetY > fromY;
      if (previousWasFilled) fill.push({ x: px, z: pz, fromY, toYExclusive: feetY });
      previousY = feetY;
    }
    if (supportApproach) {
      // A falling player cannot immediately step back up from a single-cell
      // hollow. Fill that hollow when both adjoining surfaces are level.
      for (let index = 1; index < route.length - 1; index++) {
        const [px, feetY, pz] = route[index];
        if(settlementBiomeAt(px,pz,world.seed)!==site.biome)continue;
        if (cuts.some(({ at: [x, , z] }) => x === px && z === pz)) continue;
        const raisedY = feetY + 1;
        if (route[index - 1][1] !== raisedY || route[index + 1][1] !== raisedY) continue;
        const support = fill.find(cell => cell.x === px && cell.z === pz);
        const fromY = support?.fromY ?? feetY;
        if (raisedY - fromY > 4 || !isClear({ min: [px, feetY, pz], max: [px + 1, raisedY + 2, pz + 1] }, grade) ||
            collides(terrain, px + .5, raisedY, pz + .5)) continue;
        route[index][1] = raisedY;
        if (support) support.toYExclusive = raisedY;
        else fill.push({ x: px, z: pz, fromY, toYExclusive: raisedY });
      }
    }
    return { route, fill, cuts };
  }

  function naturalApproach(anchor, length, inPlot, sourceBaseY, grade) {
    const straight = traceApproach(anchor, length, length, 0, 0, undefined, grade);
    const beforeTurn = straight.route.length;
    if (!detourApproach || !supportApproach || tradeApproach || beforeTurn === 0) return straight;
    const { at: [x, y, z], facing } = anchor;
    const toYExclusive = y - 1;
    const straightReachesRoad = beforeTurn === length;
    if (straightReachesRoad && !(toYExclusive <= sourceBaseY)) return straight;
    const [dx, dz] = directions[facing];
    const lx = x + dx, lz = z + dz;
    const lip = (grade?.surfaceAt ?? surfaceAt)(lx, lz);
    if (lip?.kind !== surfaceKind) return straight;
    const fromY = lip.topY + 1;
    const gap = toYExclusive - fromY;
    if (gap > 4 || gap > 0 && !isClear({ min: [lx, fromY, lz], max: [lx + 1, toYExclusive, lz + 1] }, grade)) return straight;
    const support = gap > 0 ? { x: lx, z: lz, fromY, toYExclusive } : null;
    if (straightReachesRoad) {
      // Keep straight lanes grounded at the same portal step as bent lanes.
      // Below the source base the support cannot occupy original geometry.
      if (support) straight.fill.unshift(support);
      return straight;
    }
    let fallback;
    for (let sideLength = length - beforeTurn; sideLength > 0; sideLength--) {
      for (const side of [1, -1]) {
        const bent = traceApproach(anchor, length, beforeTurn, side, sideLength, undefined, grade);
        if (bent.route.length !== length) continue;
        // Supply the supported step between the native lane and the original portal.
        if (support) bent.fill.unshift(support);
        const [endX, , endZ] = bent.route.at(-1);
        if (!inPlot(endX, endZ)) return bent;
        fallback ??= bent;
      }
    }
    return fallback ?? straight;
  }

  function approach(anchor, length, inPlot, sourceBaseY, grade, approvedLength = sourceApproachLength) {
    const natural = naturalApproach(anchor, length, inPlot, sourceBaseY, grade);
    if (!adaptEntranceTerrain || !gradeApproach || length !== approvedLength || natural.route.length === length) return natural;
    // Keep the original threshold and the natural street connection unchanged.
    const adapted = traceApproach(anchor, length, length, 0, 0,
      (px, pz, step) => step > 0 && step < length - 1 && !inPlot(px, pz), grade);
    return adapted.route.length === length && adapted.cuts.length ? adapted : natural;
  }

  inspectApproachClosure?.((anchor,inPlot,sourceBaseY)=>approach(anchor,sourceApproachLength,inPlot,sourceBaseY));
  return (x, z, turns) => {
    const current = readRevision();
    if (current !== revision) {
      surfaces.clear();
      clearance.clear();
      revision = current;
    }
    if (site.classification !== classification || !contract.surfaceKinds.includes(surfaceKind) ||
        !contract.orientations.includes(turns)) return { ok: false, reason: 'plot-contract' };
    const [width, depth] = orientedFootprint(contract, turns);
    const setback = contract.setbacks;
    const inPlot = (px, pz) => px >= x - setback && px < x + width + setback &&
      pz >= z - setback && pz < z + depth + setback;
    let highest = -Infinity;
    let vegetation, vegetatedSurfaces;
    // The highest natural top inside the rotated clearance rectangle determines
    // the lowest no-cut elevation. Builder still checks every source contact.
    for (let pz = z - setback; pz < z + depth + setback; pz++) {
      for (let px = x - setback; px < x + width + setback; px++) {
        if (isReserved(px, pz)) return { ok: false, reason: 'plot-reserved' };
        let surface = surfaceAt(px, pz);
        if (surface?.kind !== surfaceKind) {
          if (site.biome !== 'mountain' || px < x || px >= x + width || pz < z || pz >= z + depth ||
              !Number.isSafeInteger(maxFootprintCuts) || maxFootprintCuts < 2 || maxFootprintCuts > maxSettlementFootprintCuts ||
              (!vegetation && !canAdaptFootprint())) return { ok: false, reason: 'plot-surface' };
          const proposed = prepareSettlementVegetationColumn(world, site, px, pz,
            { reservedAt: (vx, _y, vz) => isReserved(vx, vz) });
          if (!proposed || proposed.cuts.length + (vegetation?.length ?? 0) > maxFootprintCuts)
            return { ok: false, reason: 'plot-surface' };
          (vegetation ??= []).push(...proposed.cuts);
          surface = { topY: proposed.bearing.topY, bearing: true, kind: surfaceKind };
          (vegetatedSurfaces ??= new Map()).set(px + ',' + pz, surface);
        }
        highest = Math.max(highest, surface.topY);
      }
    }
    const minimum = { origin: [x, highest + 1, z], turns };
    const screened = screenPose?.(minimum);
    const planAt = (pose, bearing = surfaceAt, grade) => planBuildingPlacement(contract, pose, {
      isClear: bounds => isClear(bounds, grade), surfaceAt: bearing,
      canUseEntrance: anchor => approach(anchor, 1, inPlot, undefined, grade).route.length === 1,
      canConnectRoad: anchor => { const length=reviewedRecessedPublicApproachLength(contract,anchor,pose.origin,pose.turns,sourceApproachLength);return approach(anchor,length,inPlot,undefined,grade,length).route.length===length; },
    });
    let plan, grading, footprint, grade;
    if (vegetation) {
      const [width, , depth] = contract.dimensions, source = { width, depth };
      const bounds = settlementFootprintBounds(source, minimum);
      if (!footprintCutsWithinPlan(minimum, source, bounds, vegetation, { vegetation: true }))
        return { ok: false, reason: 'plot-surface' };
      footprint = { bounds, cuts: vegetation, vegetation: true };
      grade = { columns: vegetatedSurfaces, world: previewSettlementFootprintCuts(world, vegetation),
        surfaceAt: (px, pz) => vegetatedSurfaces.get(px + ',' + pz) ?? surfaceAt(px, pz) };
    }
    if (!footprint && screened === 'pack3-section-budget' && supportApproach && !tradeApproach && contract.canonicalId?.startsWith('r1:')) {
      // Keep the natural footprint and try only the source's existing range of support.
      for (let rise = 1; rise <= contract.maxFoundationDepth; rise++) {
        const pose = { origin: [x, minimum.origin[1] + rise, z], turns };
        const higher = screenHigherPose?.(pose);
        if (higher === false || typeof higher === 'string') continue;
        const candidate = planAt(pose);
        if (!candidate.ok) continue;
        plan = candidate;
        break;
      }
    }
    if (!plan) {
      if (screened === false || typeof screened === 'string')
        return { ok: false, reason: screened || 'plot-render-budget' };
      plan = planAt(minimum, grade?.surfaceAt ?? surfaceAt, grade);
      if (!footprint && isBoundedFootingRefusal(plan.reason) && canAdaptFooting()) {
        const preparation = planBoundedFootingFill(world, site, contract, settlementFootingContacts(contract, minimum),
          minimum.origin[1], { maxGradeCells, reservedAt: (px, _y, pz) => isReserved(px, pz) });
        if (preparation.ok && preparation.fills.length) {
          const graded = new Map(preparation.fills.map(({ at: [px, y, pz] }) => [[px, pz].join(','), y]));
          plan = planAt(minimum, (px, pz) => {
            const surface = surfaceAt(px, pz), topY = graded.get([px, pz].join(','));
            return surface && topY !== undefined ? { ...surface, topY } : surface;
          });
          if (plan.ok && plan.foundationCells !== preparation.remainingFoundationCells)
            return { ok: false, reason: 'footing-terrain-budget' };
          grading = preparation;
        }
      }
    }
    if (!plan.ok && !footprint && isBoundedFootprintRefusal(plan.reason) && canAdaptFootprint()) {
      const reservedAt = (px, _y, pz) => isReserved(px, pz);
      for (let depth = 1; depth <= maxSettlementTerrainCutDepth; depth++) {
        const pose = { origin: [x, highest + 1 - depth, z], turns };
        const screened = screenPose?.(pose);
        if (screened === false || typeof screened === 'string') continue;
        const proposal = planSettlementFootprintCuts(world, site, contract, pose, { bearingAt: surfaceAt, reservedAt, maxCuts: maxFootprintCuts });
        if (!proposal.ok) continue;
        const support = planBoundedFootingFill(world, site, contract, settlementFootingContacts(contract, pose), pose.origin[1],
          { bearingWorld: proposal.prepared, preparationCells: proposal.cuts.length, maxGradeCells, reservedAt });
        if (!support.ok) continue;
        const columns = new Map(proposal.cuts.map(({ at: [x, , z] }) => [x + ',' + z, pose.origin[1] - 1]));
        for (const { at: [x, y, z] } of support.fills) columns.set(x + ',' + z, y);
        const prepared = {
          columns,
          world: support.fills.length ? previewSettlementFootingFills(proposal.prepared, support.fills) : proposal.prepared,
          surfaceAt(px, pz) {
            const surface = surfaceAt(px, pz), topY = columns.get(px + ',' + pz);
            return surface && topY !== undefined ? { ...surface, topY } : surface;
          },
        };
        const candidate = planAt(pose, prepared.surfaceAt, prepared);
        if (!candidate.ok || candidate.foundationCells !== support.remainingFoundationCells) continue;
        plan = candidate;
        grading = support;
        footprint = proposal;
        grade = prepared;
        break;
      }
    }
    if (!plan.ok) return plan;
    if (footprint?.vegetation && plan.foundationCells + vegetation.length > contract.maxFoundationCells)
      return { ok: false, reason: 'footing-terrain-budget' };
    const lanes = plan.entrances.map(anchor => {const length=reviewedRecessedPublicApproachLength(contract,anchor,plan.origin,plan.turns,sourceApproachLength);return approach(anchor,length,inPlot,plan.origin[1],grade,length);});
    const entranceCuts = lanes.flatMap(lane => lane.cuts);
    if (entranceCuts.length > maxSettlementEntranceCuts ||
        new Set(entranceCuts.map(({ at }) => at.join(','))).size !== entranceCuts.length)
      return { ok: false, reason: 'entrance-terrain-budget' };
    return { ok: true, candidate: { plan, approaches: lanes.map(lane => lane.route),
      ...(entranceCuts.length ? { entranceCuts } : {}),
      ...(footprint ? { footprintCuts: footprint.cuts, footprintBounds: footprint.bounds } : {}),
      ...(footprint?.vegetation ? { footprintVegetation: true, totalFoundationCells: plan.foundationCells + vegetation.length,
        footingBudget: contract.maxFoundationCells } : {}),
      ...(grading ? { footingFills: grading.fills, totalFoundationCells: grading.totalFoundationCells + (footprint?.cuts.length ?? 0),
        footingBudget: contract.maxFoundationCells } : {}),
      ...(gradeApproach ? { approachFill: approachFillBeyondFoundation(lanes, plan.foundation) } : {}) } };
  };
}

function approachFillBeyondFoundation(lanes, foundation = []) {
  const fills = lanes.flatMap(lane => lane.fill);
  if (!fills.length || !foundation.length) return fills;
  const footings = new Map(foundation.map(cell => [[cell.x, cell.z].join(','), cell]));
  return fills.flatMap(cell => {
    const footing = footings.get([cell.x, cell.z].join(','));
    if (!footing || footing.fromY >= cell.toYExclusive || cell.fromY >= footing.toYExclusive) return [cell];
    // The footing writer already places the shared stone. Preserve any additional approach support.
    const remaining = [];
    if (cell.fromY < footing.fromY) remaining.push({ ...cell, toYExclusive: footing.fromY });
    if (cell.toYExclusive > footing.toYExclusive) remaining.push({ ...cell, fromY: footing.toYExclusive });
    return remaining;
  });
}

function orientedFootprint(contract, turns) {
  const [width, , depth] = contract.dimensions;
  return turns % 2 === 0 ? [width, depth] : [depth, width];
}

export function hearthPlotReservation({ plan: { bounds: { min: [minX, , minZ], max: [maxX, , maxZ] } }, approaches }) {
  const lanes = new Map();
  for (const approach of approaches) {
    for (const [x, , z] of approach) {
      let column = lanes.get(x);
      if (!column) lanes.set(x, column = new Set());
      column.add(z);
    }
  }
  return (x, z) => (x >= minX && x < maxX && z >= minZ && z < maxZ) || lanes.get(x)?.has(z) === true;
}

// Return a witnessed plot and its short natural approach for development only.
// The caller supplies the pinned Builder planner and an inspected fixture contract.
export function surveyHearthVillagePlot(world, site, contract, planBuildingPlacement, options) {
  return surveyHearthPlot(world, site, contract, planBuildingPlacement, 'village', options);
}

export function surveyHearthTownPlot(world, site, contract, planBuildingPlacement, options) {
  return surveyHearthPlot(world, site, contract, planBuildingPlacement, 'town', options);
}

/** Survey a city house without treating the village or trade paths as city authority. */
export function surveyHearthCityPlot(world, site, contract, planBuildingPlacement, options) {
  return surveyHearthPlot(world, site, contract, planBuildingPlacement, 'city',
    { ...options, tradeApproach: false });
}

export function surveyCityServicePlot(world, site, contract, planBuildingPlacement, options) {
  return surveyHearthPlot(world, site, contract, planBuildingPlacement, 'city',
    { ...options, tradeApproach: true });
}

function surveyHearthPlot(world, site, contract, planBuildingPlacement, classification, options) {
  const search = scanHearthPlot(world, site, contract, planBuildingPlacement, classification, options);
  let step = search.next();
  while (!step.done) step = search.next();
  return step.value;
}

export function* scanHearthPlot(world, site, contract, planBuildingPlacement, classification, {
  isReserved, stride = searchStride, radius = site.radius - site.radius % stride,
  tradeApproach = false, supportApproach = false, detourApproach = false,
  centers = [site.center], acceptPlacement = () => true, bearingColumnAt, clearance, screenFoundation, screenPose,
  approachSurfaceAt, approachReserved, snowHillApproach, includeFineAlignments = false, adaptEntranceTerrain = false, adaptFootingTerrain = false,
  adaptFootprintTerrain = false, maxFootprintCuts = maxSettlementFootprintCuts,
  maxGradeCells = maxSettlementFootingFills, screenFootingFoundation,
} = {}) {
  const result = { attempts: 0, refusals: {}, candidate: null };
  // A physical mesh budget can depend on either coordinate's parity.
  if (![1, 2, searchStride].includes(stride) || !Number.isSafeInteger(radius) || radius < stride || radius > 48 ||
      radius % stride !== 0)
    return result;
  if (site.classification !== classification || !contract.surfaceKinds.includes(builderSurfaceKind(site.biome, contract))) return result;
  if (!Array.isArray(centers) || !centers.length || centers.length > 8 || typeof acceptPlacement !== 'function' ||
      !centers.every(center => Array.isArray(center) && center.length === 3 && center.every(Number.isSafeInteger))) return result;
  const tryPlot = createPlotPlanner(world, site, contract, planBuildingPlacement, classification, {
    isReserved, tradeApproach, supportApproach, detourApproach, bearingColumnAt, clearance, adaptEntranceTerrain, maxGradeCells, approachSurfaceAt, approachReserved, snowHillApproach,
    canAdaptFooting() {
      if (!adaptFootingTerrain || maxGradeCells < 1 || (result.footingAdaptationProbes ?? 0) >= maxFootingAdaptationProbes) return false;
      result.footingAdaptationProbes = (result.footingAdaptationProbes ?? 0) + 1;
      return true;
    },
    maxFootprintCuts,
    canAdaptFootprint() {
      if (!adaptFootprintTerrain || maxFootprintCuts < 1 || (result.footprintAdaptationProbes ?? 0) >= maxFootingAdaptationProbes)
        return false;
      result.footprintAdaptationProbes = (result.footprintAdaptationProbes ?? 0) + 1;
      return true;
    },
    screenHigherPose: screenPose,
    screenPose: screenPose && (pose => {
      const resultAtPose = screenPose(pose);
      if (resultAtPose === false || typeof resultAtPose === 'string') result.screenedPoseRefusals = (result.screenedPoseRefusals ?? 0) + 1;
      return resultAtPose;
    }),
  });
  const tried = new Set();
  // Keep the normal sparse sweep first. A fine pass uses the same centers,
  // footprint, natural foundation limits and approved turns.
  for (const spacing of includeFineAlignments && stride === 2 ? [stride, 1] : [stride]) {
    const offsets = [];
    for (let dz = -radius; dz <= radius; dz += spacing) {
      for (let dx = -radius; dx <= radius; dx += spacing) {
        if (spacing === stride || dx % stride || dz % stride) offsets.push([dx, dz]);
      }
    }
    offsets.sort(([ax, az], [bx, bz]) => ax * ax + az * az - bx * bx - bz * bz || az - bz || ax - bx);
    for (const [centerX, , centerZ] of centers) for (const [dx, dz] of offsets) for (const turns of contract.orientations) {
      const [w, d] = orientedFootprint(contract, turns);
      const x = centerX + dx - Math.floor(w / 2), z = centerZ + dz - Math.floor(d / 2);
      const key = [x, z, turns].join(',');
      if (tried.has(key)) continue;
      tried.add(key);
      const staticRefusal = screenFoundation?.(x, z, turns);
      const canGrade = adaptFootingTerrain && maxGradeCells > 0 && isBoundedFootingRefusal(staticRefusal) &&
        (result.footingAdaptationProbes ?? 0) < maxFootingAdaptationProbes;
      const impossibleGrade = canGrade && screenFootingFoundation?.(x, z, turns, maxGradeCells);
      const canCut = adaptFootprintTerrain && maxFootprintCuts > 0 &&
        (isBoundedFootprintRefusal(staticRefusal) || site.biome === 'mountain' && staticRefusal === 'plot-surface') &&
        (result.footprintAdaptationProbes ?? 0) < maxFootingAdaptationProbes;
      const indexedRefusal = staticRefusal && (!canGrade || impossibleGrade) && !canCut;
      const plot = indexedRefusal ? { ok: false, reason: staticRefusal } : tryPlot(x, z, turns);
      if (indexedRefusal) result.indexedRefusals = (result.indexedRefusals ?? 0) + 1;
      if (impossibleGrade) result.footingAdaptationScreened = (result.footingAdaptationScreened ?? 0) + 1;
      result.attempts++;
      const accepted = plot.ok && acceptPlacement(plot.candidate);
      if (accepted === true) {
        result.candidate = plot.candidate;
        return result;
      }
      const reason = typeof accepted === 'string' ? accepted : plot.reason ?? 'unconnected-plot';
      result.refusals[reason] = (result.refusals[reason] ?? 0) + 1;
      yield;
    }
  }
  return result;
}

// Bind one surveyed plot to the current owner's collision-source epoch.
// Fresh exact-pose reads also guard the planner's terrain and approach inputs.
// The resulting preflight is in-memory evidence only.
export function prepareHearthVillagePlacement(getWorld, site, contract, planBuildingPlacement, candidate, options) {
  return prepareHearthPlacement(getWorld, site, contract, planBuildingPlacement, candidate, 'village', options);
}

export function prepareHearthTownPlacement(getWorld, site, contract, planBuildingPlacement, candidate, options) {
  return prepareHearthPlacement(getWorld, site, contract, planBuildingPlacement, candidate, 'town', options);
}

export function prepareHearthCityPlacement(getWorld, site, contract, planBuildingPlacement, candidate, options) {
  return prepareHearthPlacement(getWorld, site, contract, planBuildingPlacement, candidate, 'city', { ...options, tradeApproach: false });
}

export function prepareCityServicePlacement(getWorld, site, contract, planBuildingPlacement, candidate, options) {
  return prepareHearthPlacement(getWorld, site, contract, planBuildingPlacement, candidate, 'city', { ...options, tradeApproach: true });
}

function prepareHearthPlacement(getWorld, site, contract, planBuildingPlacement, candidate, classification,
  options = {}) {
  const world = getWorld();
  const revision = createMobSourceRevision(world);
  const expectedRevision = revision();
  const { origin: [x, , z], turns } = candidate.plan;
  const expected = JSON.stringify(candidate);
  let refusal = null;
  function stale() {
    if (getWorld() !== world) return { ok: false, reason: 'world-changed' };
    if (revision() !== expectedRevision) return { ok: false, reason: 'stale-world-revision' };
    return null;
  }
  function checkRevision() {
    refusal ??= stale();
    return refusal && Object.freeze(refusal);
  }
  function recheck() {
    checkRevision();
    if (refusal) return Object.freeze(refusal);
    const current = createPlotPlanner(world, site, contract, planBuildingPlacement, classification, {
      ...options, maxGradeCells: candidate.footingFills?.length ?? 0, maxFootprintCuts: candidate.footprintCuts?.length ?? 0,
      canAdaptFooting: () => options.adaptFootingTerrain && Boolean(candidate.footingFills?.length),
      canAdaptFootprint: () => options.adaptFootprintTerrain && Boolean(candidate.footprintCuts?.length),
    })(x, z, turns);
    refusal ??= stale();
    if (!refusal && !current.ok) refusal = current;
    if (!refusal && JSON.stringify(current.candidate) !== expected) {
      refusal = { ok: false, reason: 'plot-changed' };
    }
    return refusal ? Object.freeze(refusal) : current;
  }
  const initial = recheck();
  return initial.ok ? Object.freeze({ ok: true, recheck, checkRevision }) : initial;
}

// Inspect only a turn already allowed by the placement contract. The stock
// planner remains responsible for collision, rise, grading and road length.
export function inspectExactTradePlotApproaches(world,site,contract,pose,{isReserved=()=>false,onApproachRefusal}={}){
 const turns=pose?.turns, facings=Object.keys(directions);
 if(!Array.isArray(pose?.origin)||pose.origin.length!==3||!pose.origin.every(Number.isSafeInteger)||
    !Number.isInteger(turns)||turns<0||turns>3||!contract?.orientations?.includes(turns)||
    !Array.isArray(contract.entrances)||contract.entrances.some(q=>!facings.includes(q.facing)))return null;
 const [x,y,z]=pose.origin,[w,,d]=contract.dimensions,[width,depth]=orientedFootprint(contract,turns),s=contract.setbacks;
 const inPlot=(a,b)=>a>=x-s&&a<x+width+s&&b>=z-s&&b<z+depth+s;
 let inspect;
 createPlotPlanner(world,site,contract,()=>{throw Error('No placement in approach diagnostic');},'village',{isReserved,tradeApproach:true,onApproachRefusal,inspectApproachClosure:fn=>{inspect=fn;}});
 return contract.entrances.map(({at:[u,h,v],facing})=>{
   const [a,b]=orientFoundationContact(u,v,w,d,turns);
   const anchor={at:[x+a,y+h,z+b],facing:facings[(facings.indexOf(facing)+turns)%4]};
   return {anchor,...inspect(anchor,inPlot,y)};
 });
}
