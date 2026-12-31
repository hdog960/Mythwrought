import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';

// Exact visitor-access declarations. A match cannot assign a service, reserve
// land, or stand in for mounted and installed proof of a particular site.
const sha=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
function frozen(value){
  if(value && typeof value==='object') {
    for(const v of Object.values(value))frozen(v);
    Object.freeze(value);
  }
  return value;
}

export const approvedVisitorLodges=frozen([
  {
    key:'glimmerhook',
    canonicalId:'r1:fishing-lodge:enchanted-forest:medium:001',
    sourceVersion:'391854791d0bedd531979153ebff2cae4f44e2a3687a7eed650586b19674559a',
    placementContractSha256:'f641091981338cc2d3ae9a9790a1fa4648180dd2fcca7512c077f4afd98278b3',
    entrance:[13, 1, 1],
    fixtureAsset:'live:wood',
    fixtures:[
      ['nonworking-fish-smoking-rack',[6, 1, 5]],
      ['dry-reed-net-cabinet',[22, 1, 6]],
      ['hanging-cordage-no-crafting',[14, 1, 17]],
      ['unlit-marsh-buoy',[20, 1, 28]],
    ],
    rooms:[
      ['wide-crossbeam-boatkeepers-gathering',[13, 1, 5]],
      ['narrow-reed-drying-spine',[14, 1, 16]],
      ['east-projecting-signal-and-storage',[21, 1, 28]],
    ],
  },
  {
    key:'highcrag',
    canonicalId:'r1:fishing-lodge:mountain:medium:001',
    sourceVersion:'025c51fdbe9e158c25198f82e66b3f96b2126b0d9cc227e30b282fd586e91209',
    placementContractSha256:'9a3e25a948482a616ade01c9187acdcc3258ad5ec7a0723d2638cdf21db484d9',
    entrance:[12, 1, 1],
    fixtureAsset:'live:wood',
    fixtures:[
      ['rope-drying-rack',[7, 1, 5]],
      ['cliff-fishing-ledger',[20, 1, 5]],
      ['dry-hookline-shell',[5, 1, 15]],
      ['lookout-stone-bench',[8, 1, 25]],
      ['empty-landing-bucket',[13, 1, 26]],
    ],
    rooms:[
      ['wide-cliff-receiving-room',[12, 1, 5]],
      ['narrow-vertical-hook-drying-wing',[5, 1, 16]],
      ['offset-lookout-and-tackle-landing',[9, 1, 25]],
    ],
  },
  {
    key:'rimecurrent',
    canonicalId:'r1:fishing-lodge:snow:small:004',
    sourceVersion:'f60a2b13b8f6b59f996b93ad8e281ac0edc7544ba8e5f6812b1f906f1aab00ad',
    placementContractSha256:'86e05211e0abedd1ba24ead87a22f440c7781c87ee4bec855d47c8ec07087d36',
    entrance:[26, 1, 2],
    fixtureAsset:'pack4:059',
    fixtures:[
      ['wave11-fishing-lodge-inert-architectural-element-0',[22, 1, 6]],
      ['wave11-fishing-lodge-inert-architectural-element-1',[9, 1, 14]],
      ['wave11-fishing-lodge-inert-architectural-element-2',[34, 1, 15]],
      ['wave11-fishing-lodge-inert-architectural-element-3',[14, 1, 28]],
      ['wave11-fishing-lodge-inert-architectural-element-4',[7, 1, 38]],
      ['wave11-fishing-lodge-inert-architectural-element-5',[38, 1, 36]],
      ['wave11-fishing-lodge-inert-architectural-element-6',[23, 1, 47]],
    ],
    rooms:[
      ['entrance and public passage',[26, 1, 7]],
      ['western working zone',[38, 1, 18]],
      ['eastern special chamber',[25, 1, 26]],
      ['rear protected stores',[9, 1, 41]],
    ],
  },
  {"key":"cliffnet","canonicalId":"r1:fishing-lodge:mountain:medium:002","sourceVersion":"296ef29fc72ed3214138701ec75fa3bd687bb0aa798348580b23a4e0e1d7ed96","placementContractSha256":"dd74683ca5f4868d752b3d27c12ba9c3c6810994cfabcecfeca75005c12b564c","entrance":[23,1,1],"fixtureAssets":["pack4:059","pack4:058","pack4:059","pack4:057","pack4:059","pack4:056","pack4:057","pack4:056","pack4:057"],"fixtures":[["weighing and packing ledger",[23,1,5]],["driver waiting bench",[28,1,10]],["packing table",[16,1,16]],["dry packaging",[12,1,19]],["net repairs",[5,1,18]],["net store barrel",[5,1,23]],["chilled catch crate",[27,1,20]],["cold room barrel",[31,1,24]],["staged load bin",[16,1,26]]],"rooms":[["office",[24,1,5]],["packing",[17,1,16]],["net-room",[6,1,18]],["cold-room",[28,1,20]],["platform",[17,1,26]]]},
  {"key":"palecreel","canonicalId":"r1:fishing-lodge:enchanted-forest:large:002","sourceVersion":"6f136a7bf58dc03aff7e085aa6061bb58db3520379ac58ad2e0652050cf696ea","placementContractSha256":"a8c3f45b8f109e99dc4c7ec926e69cf6469ab31fff86b39b0576b0a5a99dc992","entrance":[11,1,1],"fixtureAssets":["pack4:059","pack4:058","pack4:059","pack4:056","pack4:057","pack4:056","pack4:059","pack4:058","pack4:057","pack4:059","pack4:056","pack4:056"],"fixtures":[["office ledger table",[9,1,6]],["arrival bench",[15,1,5]],["sorting table",[20,1,16]],["sorting barrel",[28,1,17]],["cool room box",[32,1,8]],["cool room barrel",[36,1,12]],["net stretching table",[9,1,23]],["net mending bench",[13,1,24]],["dispatch crate",[28,1,26]],["dispatch ledger",[33,1,26]],["west slip barrel",[13,1,32]],["east slip barrel",[31,1,32]]],"rooms":[["office",[10,1,6]],["sorting",[21,1,16]],["cold-store",[33,1,8]],["mending",[10,1,23]],["dispatch",[29,1,26]],["west-boardwalk",[14,1,32]],["east-boardwalk",[32,1,32]]]},
  {"key":"netwillow","canonicalId":"r1:fishing-lodge:enchanted-forest:small:004","sourceVersion":"5a73f99d66cc3e7425c542b5ab78ccfb0ca037cff0249060a986cdc29217171a","placementContractSha256":"aa6c1a9c68ac115ce156bb16f3cc05093c0dc976df6445de292e9d1376dd8a12","entrance":[15,1,1],"fixtureAssets":["pack5:086","pack4:056","pack4:059","pack4:059","pack4:058","pack4:057","pack4:056","pack4:057","pack4:056"],"fixtures":[["weighing ledger counter",[14,1,5]],["arrival catch barrel",[19,1,7]],["sorting table",[16,1,16]],["net mending table",[6,1,16]],["net mending bench",[8,1,20]],["cold stock crate",[27,1,22]],["cool catch barrel",[29,1,19]],["loading manifest crate",[18,1,21]],["quay barrel",[24,1,27]]],"rooms":[["weighing",[15,1,5]],["gallery",[17,1,16]],["net-room",[7,1,16]],["cold-store",[28,1,22]],["loading-shed",[19,1,21]],["quay",[25,1,27]],["drying",[7,1,25]]]},
  {"key":"icewillow","canonicalId":"r1:fishing-lodge:snow:medium:003","sourceVersion":"9e843524f8d042500be5cc1539fe54eb71f393b393372f3d62bef30cf33f07a7","placementContractSha256":"a31b0ead144863f1bf94d932a639fbbc6db531f1dd54cc3d896bff6e5f785973","entrance":[9,1,1],"fixtureAssets":["pack4:059","pack4:057","pack4:058","pack4:058","pack4:057","pack4:059","pack4:057"],"fixtures":[["arrival-bench",[9,1,10]],["gear-rack",[21,1,10]],["repair-table",[8,1,24]],["sorting-table",[26,1,25]],["net-drying-rack",[23,1,35]],["landing-bench",[33,1,36]],["spare-rack",[34,1,49]]],"rooms":[["arrival",[10,1,10]],["gear",[22,1,10]],["repair",[9,1,24]],["sorting",[27,1,25]],["drying",[24,1,35]],["landing",[34,1,36]],["rear-store",[35,1,49]]],"legacyEvidenceMode":"legacy-explicit-inert","authorProgram":"staggered cold-weather arrival and gear store, middle net repair rooms, offset southern landing and drying annex around a side snow recess; no ice water or fishing simulation"},
  {"key":"cragfin","canonicalId":"r1:fishing-lodge:mountain:small:003","sourceVersion":"9529f492ffc4542a2008f296e5abb8cf977f9c43ce27609ba7617cdb6e7546aa","placementContractSha256":"04ce2fc0676f377404638ccca096dab87018e2689c0381c8b2c1582cda645e92","entrance":[21,1,3],"fixtureAssets":["pack4:059","pack4:057","pack4:059","pack4:057","pack4:059","pack4:059"],"fixtures":[["chart-desk",[17,1,5]],["map-crate",[26,1,17]],["dispatch-table",[23,1,27]],["net-store",[5,1,30]],["dry-net-table",[37,1,36]],["sorting-table",[45,1,22]]],"rooms":[["chart",[18,1,5]],["dispatch",[24,1,27]],["gear",[6,1,30]],["net-drying",[38,1,36]],["sorting",[46,1,22]]],"legacyEvidenceMode":"legacy-authored-no-simulation","authorProgram":"Long east-facing net hall linked to a north chart lodge and west gear bay; sheltered return route connects two offset dry sorting wings. No simulated fishing, water or vessels."},
  {"key":"icehook","canonicalId":"r1:fishing-lodge:snow:small:001","sourceVersion":"2ebca2a2a8ef38d19b819ef9bfdf83bcd1d9d5944a60c0b31d903bc187920aea","placementContractSha256":"b3753b669aa6de6d784967f59a10fb8a5638928dc9dfb0e15a91a033362b824c","entrance":[11,1,1],"fixtureAssets":["live:wood","live:wood","live:wood","live:wood","pack1:005"],"fixtures":[["dry-net-knot-frame",[8,1,4]],["unused-ice-pier-chart",[19,1,4]],["cold-rope-spool",[18,1,15]],["frozen-basket-ledger",[8,1,24]],["snow-beam-trim",[9,1,6]]],"rooms":[["front-cold-trade-bay",[9,1,4]],["middle-east-net-room",[19,1,15]],["rear-west-dry-cooperative",[9,1,24]]],"exactPhysicalTrim":{"asset":"pack1:005","at":[9,1,6],"purpose":"snow-beam-trim","numericId":13,"orientation":"north","stockIdentity":"Polished stone"}},
  {"key":"brookdock","canonicalId":"r1:fishing-lodge:temperate:medium:001","sourceVersion":"07ac9992ca2c1dda472649dfdf26db0efb1c0611b4b80adb1174ebcec4444407","placementContractSha256":"395d765cd3d6fb594c9fbe975002c9051ee75f01913ca84d6834da7ff022aa85","entrance":[15,1,1],"fixtureAssets":["live:wood","live:wood","live:wood","live:wood","live:wood","live:wood","pack1:002"],"fixtures":[["dry-fishing-map",[8,1,5]],["empty-pier-certificate",[23,1,5]],["static-net-station",[5,1,19]],["unused-lodging-clock",[25,1,17]],["retired-boat-plan",[16,1,24]],["weather-log",[18,1,32]],["oak-beam-source-swatch",[18,1,6]]],"rooms":[["front-crescent-dry-pier",[9,1,5]],["west-bent-netting-run",[6,1,19]],["east-trade-watch",[26,1,17]],["narrow-south-crossbar",[17,1,24]],["rear-log-cooperative",[19,1,32]]],"exactPhysicalSample":{"asset":"pack1:002","at":[18,1,6],"purpose":"oak-beam-source-swatch","orientation":"north","numericId":10,"stockIdentity":"Stone bricks","materialFamily":"masonry","authoredLabelNotMaterialClaim":true}},
  {"key":"cloudhook","canonicalId":"r1:fishing-lodge:mountain:large:001","sourceVersion":"f542604b8c2ad8e8d328b758c70f284775a1776511aa595025fd0879e17be40f","placementContractSha256":"d0d97f5d71af219487e694b1e145c3fff54fb8d08b5bcaffd6a97c60186c56ec","entrance":[19,1,1],"fixtureAssets":["live:wood","live:wood","live:wood","live:wood","live:wood","live:wood","pack1:006"],"fixtures":[["dry-creel-sample",[17,1,5]],["cliff-ledger",[24,1,5]],["nonoperating-ice-hook",[6,1,20]],["route-stone",[32,1,21]],["windy-dry-map",[18,1,28]],["retired-boat-plans",[9,1,39]],["mountain-masonry-source-sample",[22,1,6]]],"rooms":[["front-crossbay-landing",[18,1,5]],["west-stone-net-gallery",[7,1,20]],["east-cliff-watch-exchange",[33,1,21]],["middle-sky-bridge",[19,1,28]],["rear-dry-charter-store",[10,1,39]]],"exactPhysicalSample":{"asset":"pack1:006","at":[22,1,6],"purpose":"mountain-masonry-source-sample","orientation":"north","numericId":14,"stockIdentity":"Carved decorative stone","materialFamily":"masonry","authoredLabelNotMaterialClaim":false}},
  {"key":"tidalroot","canonicalId":"r1:harbor-office:enchanted-forest:medium:003","sourceVersion":"674e258b7aee9ccc647c90802c4f54ece754379bcbb573860b6beacfad8e3788","placementContractSha256":"180248387d18a46a4364ad1b637880cda6aa6dbd5d4f682c04faa6f6730b4cec","sourceCategory":"harbor-office","entrance":[29,1,1],"fixtureAssets":["pack5:086","pack4:058","pack4:059","pack4:035","pack4:057","pack4:059","pack5:086","pack4:057","pack4:058","pack4:056"],"fixtures":[["harbor registry counter",[28,1,5]],["registry waiting bench",[34,1,8]],["chart table",[17,1,15]],["chart lantern",[21,1,19]],["sealed manifest chest",[8,1,21]],["archive work table",[5,1,25]],["dispatch counter",[29,1,24]],["dispatch bin",[33,1,27]],["pier head bench",[18,1,26]],["west pier mooring barrel",[12,1,34]]],"rooms":[["registry",[29,1,5]],["charts",[18,1,15]],["archive",[9,1,21]],["dispatch",[30,1,24]],["pier-head",[19,1,26]],["boardwalk",[13,1,34]]],"exactHarborPassiveEvidence":{"mode":"explicit-inert-counters","counters":[{"at":[28,1,5],"asset":"pack5:086","variant":"ledger-service","purpose":"harbor registry counter"},{"at":[29,1,24],"asset":"pack5:086","variant":"ledger-service","purpose":"dispatch counter"}]}},
  {"key":"cragchain","canonicalId":"r1:harbor-office:mountain:large:001","sourceVersion":"17ddc7d4f248c4259636c3b1a9f5dc4061544898f76b714a9920b1b41bdb81cf","placementContractSha256":"33ca792a19190826a171b89d5bb4129befec73998ddf06cb91b3a54aebbdcb0f","sourceCategory":"harbor-office","entrance":[21,1,1],"fixtureAssets":["live:wood","live:wood","live:wood","live:wood","live:wood","pack1:006"],"fixtures":[["unissued-stone-dock-permit",[9,1,5]],["unfilled-cliff-shipping-log",[36,1,6]],["unpaid-tariff-record",[23,1,19]],["anchor-plan-stack",[8,1,35]],["vertical-signal-desk",[34,1,31]],["mountain-structural-stone-sample",[32,1,6]]],"rooms":[["wide-front-state-reception",[10,1,5]],["slender-center-permit-bridge",[24,1,19]],["broad-west-cliff-ledgers",[9,1,35]],["east-suspended-signal-office",[35,1,31]]],"exactHarborPassiveEvidence":{"mode":"explicit-inert-and-physical-sample","sample":{"at":[32,1,6],"asset":"pack1:006","purpose":"mountain-structural-stone-sample","orientation":"north","stockIdentity":"Carved decorative stone","numericId":14},"authorProgram":"huge mountain sideways state hall with long narrow bridge, double-elevation wings and two genuinely open uneven courts, no ships or active tariffs"}},
  {"key":"duneseal","canonicalId":"r1:harbor-office:desert:large:002","sourceVersion":"f408da5df320b6024165547fabcbc4e62dd72f474ae84deaeef058fc127009c7","placementContractSha256":"08dc7e991785aea88eeaff4f7f396919e4c5d9b629b3541c74234929b8ee15a9","sourceCategory":"harbor-office","entrance":[44,1,9],"fixtureAssets":["pack4:058","pack4:057","pack4:059","pack4:059","pack4:057","pack4:059"],"fixtures":[["registry-bench",[36,1,34]],["archive-storage",[53,1,60]],["inspection-table",[8,1,30]],["trade-table",[80,1,22]],["sealed-storage",[16,1,65]],["chart-table",[67,1,10]]],"rooms":[["registry",[37,1,34]],["archive",[54,1,60]],["inspection",[9,1,30]],["trade-records",[81,1,22]],["sealed-storage",[17,1,65]],["chart-court",[68,1,10]]],"exactHarborPassiveEvidence":{"mode":"authored-static-no-economic-logic","authorProgram":"Long north-south manifest spine with split registry and archive halls, wide west inspection chamber, asymmetric east trade records, southwest sealed storage wing and small northeast chart court. Static civic shelter and record fixtures only; no actual harbor placement or economic logic."}},
  {"key":"willownet","canonicalId":"r1:fishing-lodge:enchanted-forest:medium:003","sourceVersion":"5b139a7c055e20c24a1312599bfec7996fff1ef344eba1a01e9e230453c1421c","placementContractSha256":"f389ededa474b915cd4813b636d02ea6985493dbf08a87f88680721a6b8f6d90","entrance":[28,1,3],"fixtureAssets":["pack4:058","pack4:059","pack4:057","pack4:057","pack4:059","pack4:058"],"fixtures":[["arrival-seat",[22,1,17]],["net-mending-table",[33,1,26]],["net-storage",[9,1,39]],["equipment-storage",[57,1,29]],["packing-table",[49,1,45]],["lookout-bench",[40,1,54]]],"rooms":[["arrival",[23,1,17]],["net-workshop",[34,1,26]],["west-net-store",[10,1,39]],["east-equipment",[58,1,29]],["packing-gallery",[50,1,45]],["rear-lookout",[41,1,54]]],"legacyEvidenceMode":"legacy-authored-no-live-fishing","authorProgram":"Offset sheltered arrival joins a broad net-mending workshop, two unequal dry equipment wings, and a rear lookout and packing gallery overlooking a recessed external quay; no liquid placement or live fishing controllers."},
  {"key":"estuary","canonicalId":"r1:harbor-office:temperate:small:001","sourceVersion":"265a0407bda3869528089594e0d3d8f9df0231206778c5b0dde8d8a710aaa07d","placementContractSha256":"3e817c599330f97236bc290f40ba458c2b9692b9ad091c132df52fc79323fb31","sourceCategory":"harbor-office","entrance":[8,1,1],"fixtureAssets":["live:wood","live:wood","live:wood","live:wood","live:wood","live:wood","live:wood"],"fixtures":[["public-counter",[4,1,5]],["public-counter",[5,1,5]],["customs-desk",[11,1,5]],["chart-table",[4,1,12]],["chart-table",[4,1,13]],["records-cabinet",[12,1,12]],["records-cabinet",[12,1,13]]],"rooms":[["public-permit-lobby",[3,1,5]],["charts-and-navigation",[5,1,12]],["ledger-office",[13,1,12]]],"exactHarborPassiveEvidence":{"mode":"legacy-explicit-inactive-economy-navigation-static-wood","author":{"categoryFunction":"public permit lobby, physical chart room and lockable records zone","economy":false,"navigationSimulation":false,"approved":false,"authoring":"fixed integer-coordinate structural program"},"exhibits":[{"at":[4,1,5],"asset":"live:wood","purpose":"public-counter","orientation":"north","occupancy":{"kind":"full-cell","bounds":[0,0,0,1,1,1]},"operational":false},{"at":[5,1,5],"asset":"live:wood","purpose":"public-counter","orientation":"north","occupancy":{"kind":"full-cell","bounds":[0,0,0,1,1,1]},"operational":false},{"at":[11,1,5],"asset":"live:wood","purpose":"customs-desk","orientation":"north","occupancy":{"kind":"full-cell","bounds":[0,0,0,1,1,1]},"operational":false},{"at":[4,1,12],"asset":"live:wood","purpose":"chart-table","orientation":"north","occupancy":{"kind":"full-cell","bounds":[0,0,0,1,1,1]},"operational":false},{"at":[4,1,13],"asset":"live:wood","purpose":"chart-table","orientation":"north","occupancy":{"kind":"full-cell","bounds":[0,0,0,1,1,1]},"operational":false},{"at":[12,1,12],"asset":"live:wood","purpose":"records-cabinet","orientation":"north","occupancy":{"kind":"full-cell","bounds":[0,0,0,1,1,1]},"operational":false},{"at":[12,1,13],"asset":"live:wood","purpose":"records-cabinet","orientation":"north","occupancy":{"kind":"full-cell","bounds":[0,0,0,1,1,1]},"operational":false}]}},
]);

export function approvedVisitorLodge(id,version){
  return approvedVisitorLodges.find(r=>r.canonicalId===id && r.sourceVersion===version);
}

export function requireVisitorLodge(source,contractOrDigest){
  const row=approvedVisitorLodge(source.id,sha(source));
  assert(row,'Unreviewed visitor lodge source or changed source version');
  assert(contractOrDigest && (typeof contractOrDigest==='string'?contractOrDigest:sha(contractOrDigest))===
    row.placementContractSha256,'Visitor lodge placement contract mismatch');
  assert(source.category===(row.key==='tidalroot'||row.key==='cragchain'||row.key==='duneseal'||row.key==='estuary'?'harbor-office':'fishing-lodge') && source.worldPlacement===false && source.liveIntegration===false);if(row.key==='tidalroot'||row.key==='cragchain'||row.key==='duneseal'||row.key==='estuary')assert.equal(row.sourceCategory,'harbor-office');
  assert(source.placements.every(c=>!c.operational&&!c.workingMechanics),'Functional source needs a service receiver');
  const exhibits=source.placements.filter(p=>p.role==='furnishing');
  if(row.key==='estuary'){const e=row.exactHarborPassiveEvidence;assert.equal(e.mode,'legacy-explicit-inactive-economy-navigation-static-wood');assert.deepEqual(source.architecturalIdentity,e.author);assert(e.author.economy===false&&e.author.navigationSimulation===false);assert.deepEqual(exhibits.map(x=>x.asset),row.fixtureAssets);assert(exhibits.length===7&&exhibits.every(x=>x.asset==='live:wood'&&x.purpose&&x.operational===false&&!Object.hasOwn(x,'workingMechanics')&&x.occupancy.kind==='full-cell'));assert.deepEqual(exhibits.map(({at,asset,purpose,orientation,occupancy,operational})=>({at,asset,purpose,orientation,occupancy,operational})),e.exhibits);}
  else if(row.key==='duneseal'){assert.equal(row.sourceCategory,'harbor-office');assert.deepEqual(exhibits.map(c=>c.asset),row.fixtureAssets,'Exact Duneseal static civic asset mismatch');assert.equal(row.exactHarborPassiveEvidence.mode,'authored-static-no-economic-logic');assert.equal(source.architecturalIdentity.program,row.exactHarborPassiveEvidence.authorProgram);assert(row.exactHarborPassiveEvidence.authorProgram.endsWith('Static civic shelter and record fixtures only; no actual harbor placement or economic logic.'));assert(exhibits.every(c=>c.label&&!Object.hasOwn(c,'workingMechanics')&&!Object.hasOwn(c,'operational')));}
  else if(row.key==='tidalroot'||row.key==='cragchain'){assert.deepEqual(exhibits.map(c=>c.asset),row.fixtureAssets,'Exact passive civic exhibit asset mismatch');const e=row.exactHarborPassiveEvidence;if(row.key==='tidalroot'){assert.equal(e.mode,'explicit-inert-counters');assert(exhibits.every(c=>c.workingMechanics===false&&c.purpose));assert.deepEqual(exhibits.filter(c=>c.asset==='pack5:086').map(({at,asset,variant,purpose})=>({at,asset,variant,purpose})),e.counters);}else{assert.equal(e.mode,'explicit-inert-and-physical-sample');assert.equal(source.architecturalIdentity.program,e.authorProgram);assert(e.authorProgram.includes('no ships or active tariffs'));const sample=exhibits.filter(c=>c.asset===e.sample.asset);assert(sample.length===1&&exhibits.filter(c=>c.asset==='live:wood'&&c.workingMechanics===false&&c.purpose).length===5);assert.deepEqual({at:sample[0].at,asset:sample[0].asset,purpose:sample[0].purpose,orientation:sample[0].orientation},{at:e.sample.at,asset:e.sample.asset,purpose:e.sample.purpose,orientation:e.sample.orientation});assert(!sample[0].operational&&!sample[0].workingMechanics);}}
  else if(row.key==='brookdock'||row.key==='cloudhook'){assert.deepEqual(exhibits.map(c=>c.asset),row.fixtureAssets,'Exact physical-swatch visitor exhibit asset mismatch');const sample=exhibits.filter(c=>c.asset===row.exactPhysicalSample.asset);assert(sample.length===1&&exhibits.filter(c=>c.asset==='live:wood'&&c.workingMechanics===false&&c.purpose).length===6);assert.deepEqual({asset:sample[0].asset,at:sample[0].at,purpose:sample[0].purpose,orientation:sample[0].orientation},{asset:row.exactPhysicalSample.asset,at:row.exactPhysicalSample.at,purpose:row.exactPhysicalSample.purpose,orientation:row.exactPhysicalSample.orientation});assert(!sample[0].operational&&!sample[0].workingMechanics);assert(row.exactPhysicalSample.materialFamily==='masonry');}
  else if(row.key==='icehook'){assert.deepEqual(exhibits.map(c=>c.asset),row.fixtureAssets,'Exact Icehook stock visitor exhibit asset mismatch');const trim=exhibits.filter(c=>c.asset===row.exactPhysicalTrim.asset);assert(trim.length===1&&exhibits.filter(c=>c.asset==='live:wood'&&c.workingMechanics===false&&c.purpose).length===4);assert.deepEqual({asset:trim[0].asset,at:trim[0].at,purpose:trim[0].purpose,orientation:trim[0].orientation},{asset:row.exactPhysicalTrim.asset,at:row.exactPhysicalTrim.at,purpose:row.exactPhysicalTrim.purpose,orientation:row.exactPhysicalTrim.orientation});assert(!trim[0].operational&&!trim[0].workingMechanics);}
  else if(row.key==='willownet'){assert.deepEqual(exhibits.map(c=>c.asset),row.fixtureAssets,'Exact Willownet stock visitor exhibit asset mismatch');assert.equal(source.architecturalIdentity.program,row.authorProgram);assert.equal(row.legacyEvidenceMode,'legacy-authored-no-live-fishing');assert(row.authorProgram.endsWith('no liquid placement or live fishing controllers.'));assert(exhibits.every(c=>c.label&&!Object.hasOwn(c,'workingMechanics')&&!Object.hasOwn(c,'operational')));}
  else if(row.key==='icewillow'||row.key==='cragfin'){assert.deepEqual(exhibits.map(c=>c.asset),row.fixtureAssets,'Exact legacy stock visitor exhibit asset mismatch');assert.equal(source.architecturalIdentity.program,row.authorProgram);if(row.key==='icewillow'){assert.equal(row.legacyEvidenceMode,'legacy-explicit-inert');assert(exhibits.every(c=>c.inert===true&&c.purpose));}else{assert.equal(row.legacyEvidenceMode,'legacy-authored-no-simulation');assert(row.authorProgram.endsWith('No simulated fishing, water or vessels.'));assert(exhibits.every(c=>c.label&&!Object.hasOwn(c,'workingMechanics')&&!Object.hasOwn(c,'operational')));}}
  else if(row.key==='cliffnet'||row.key==='palecreel'||row.key==='netwillow'){assert.deepEqual(exhibits.map(c=>c.asset),row.fixtureAssets,'Exact mixed-stock visitor exhibit asset mismatch');assert(exhibits.every(c=>c.workingMechanics===false));}
  else assert(exhibits.every(c=>c.asset===row.fixtureAsset && c.workingMechanics===false));
  assert.deepEqual(exhibits.map(p=>[row.key==='cragfin'||row.key==='duneseal'||row.key==='willownet'?p.label:p.purpose,p.at]),row.fixtures,'Visitor lodge furnishings differ');
  const walkable=new Set(source.walkable.map(p=>p.join()));
  const entrances=source.portals.filter(p=>p.from==='outside');
  assert.deepEqual(entrances.map(p=>p.at),[row.entrance]);
  assert(source.portals.every(p=>p.passable===true&&p.at[1]===1&&walkable.has(p.at.join())));
  assert.deepEqual(source.rooms.map(r=>r.id),row.rooms.map(([id])=>id));
  for(const [i,[,at]] of row.rooms.entries()){
    const room=source.rooms[i];
    assert(walkable.has(at.join()) && at.every((v,j)=>v>=room.min[j]&&v<room.max[j]),
      'Visitor stop outside authored walkable room');
  }
  return row;
}

// Local player centres. All room stops are from the individually mounted
// courses. Apertures outside a room course still need separate native proof.
export function visitorLodgeStops(source){
  const row=approvedVisitorLodge(source.id,sha(source));
  assert(row,'Unreviewed visitor lodge source or changed source version');
  return row.rooms.map(([, [x,y,z]])=>[x+.5,y,z+.5]);
}
