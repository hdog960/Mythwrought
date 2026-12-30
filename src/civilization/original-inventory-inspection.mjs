// Source-specific non-trading workdays. The first table is inspected and
// the second records the visit. Neither the table nor its contents are consumed.
const intents = { travel: ['carry-inspection-notes', 'return-to-inventory'],
  rest: ['present-inventory-record', 'inspect-inventory'] };
function freeze(row) {
  if (row && typeof row === 'object' && !Object.isFrozen(row)) {
    Object.values(row).forEach(freeze);
    Object.freeze(row);
  }
  return row;
}
function inspection(row) {
  return freeze({ ...row, turns: 0, settlement: 'town', occupation: 'inventory-clerk',
    displayName: row.building + ' Inventory Clerk', appearance: 'aw:seed-trader',
    publicShift: 0, publicService: 'inventory-inspection', intents,
    registryGeneration: 'civ-' + row.key + '-inventory-clerk' });
}

const historicalInventoryInspections = Object.freeze([
  inspection({
    key: "enchanted-forest-vesperroot",
    canonicalId: "r1:greenhouse:enchanted-forest:medium:004",
    sourceVersion: "6ff0d0eff85c440afc30601f0c7c2ddbb521fd7d7f761bb40772678a96a257d6",
    placementContractSha256: "b1c2f29edcd04eef8b65ee94abb9be96057abd3cd5937234ca8d6bd448df7ef1",
    building: "Vesperroot Lantern-Braid Conservatory",
    recordKind: "inventory",
    extents: {"x":64,"z":108},
    fixtures: [
      {"at":[28,1,6],"asset":"pack4:059","numericId":172,"orientation":0},
      {"at":[11,1,14],"asset":"pack4:059","numericId":172,"orientation":0},
      {"at":[43,1,17],"asset":"pack4:059","numericId":172,"orientation":0},
      {"at":[20,1,34],"asset":"pack4:059","numericId":172,"orientation":0},
      {"at":[7,1,48],"asset":"pack4:059","numericId":172,"orientation":0},
      {"at":[49,1,44],"asset":"pack4:059","numericId":172,"orientation":0},
      {"at":[27,1,52],"asset":"pack4:059","numericId":172,"orientation":0}
    ],
    inspectionStations: [
      {"fixture":2,"waypoint":0,"room":"western specialized suite","label":"wave14-greenhouse-inert-inventory"},
      {"fixture":0,"waypoint":24,"room":"public atrium","label":"wave14-greenhouse-inert-records"}
    ],
    publicCell: [29,1,7],
    floor: 4,
    routeOffset: [[42.5,1,17.5],[41.5,1,17.5],[40.5,1,17.5],[40.5,1,16.5],[40.5,1,15.5],[39.5,1,15.5],[39.5,1,14.5],[38.5,1,14.5],[37.5,1,14.5],[36.5,1,14.5],[35.5,1,14.5],[34.5,1,14.5],[33.5,1,14.5],[32.5,1,14.5],[31.5,1,14.5],[30.5,1,14.5],[29.5,1,14.5],[28.5,1,14.5],[28.5,1,13.5],[28.5,1,12.5],[28.5,1,11.5],[28.5,1,10.5],[28.5,1,9.5],[28.5,1,8.5],[28.5,1,7.5]],
  }),
  inspection({
    key: "desert-sunshear",
    canonicalId: "r1:greenhouse:desert:small:004",
    sourceVersion: "2bf61d1c7f79e5267ace0a5dbed67a237ced06fb2e11c2dbfb43037d95b50b39",
    placementContractSha256: "3538b5491f7e9531def6dee927d0d11f2f7dd69c8e0538438efc85b5b8371d3c",
    building: "Sunshear Crescent Reed Conservatory",
    recordKind: "inventory",
    extents: {"x":114,"z":78},
    fixtures: [
      {"at":[60,1,12],"asset":"pack4:059","numericId":172,"orientation":0},
      {"at":[35,1,24],"asset":"pack4:059","numericId":172,"orientation":0},
      {"at":[87,1,22],"asset":"pack4:059","numericId":172,"orientation":0},
      {"at":[61,1,36],"asset":"pack4:059","numericId":172,"orientation":0},
      {"at":[19,1,51],"asset":"pack4:059","numericId":172,"orientation":0},
      {"at":[101,1,52],"asset":"pack4:059","numericId":172,"orientation":0},
      {"at":[39,1,62],"asset":"pack4:059","numericId":172,"orientation":0}
    ],
    inspectionStations: [
      {"fixture":2,"waypoint":0,"room":"protected craft wing","label":"wave15-greenhouse-inert-inventory"},
      {"fixture":0,"waypoint":35,"room":"public approach hall","label":"wave15-greenhouse-inert-records"}
    ],
    publicCell: [59,1,13],
    floor: 4,
    routeOffset: [[86.5,1,22.5],[85.5,1,22.5],[84.5,1,22.5],[83.5,1,22.5],[82.5,1,22.5],[81.5,1,22.5],[80.5,1,22.5],[79.5,1,22.5],[78.5,1,22.5],[77.5,1,22.5],[76.5,1,22.5],[75.5,1,22.5],[74.5,1,22.5],[73.5,1,22.5],[72.5,1,22.5],[71.5,1,22.5],[70.5,1,22.5],[69.5,1,22.5],[68.5,1,22.5],[67.5,1,22.5],[67.5,1,21.5],[67.5,1,20.5],[67.5,1,19.5],[67.5,1,18.5],[67.5,1,17.5],[67.5,1,16.5],[67.5,1,15.5],[66.5,1,15.5],[66.5,1,14.5],[65.5,1,14.5],[64.5,1,14.5],[63.5,1,14.5],[62.5,1,14.5],[61.5,1,14.5],[60.5,1,14.5],[60.5,1,13.5]],
  }),
  inspection({
    key: "enchanted-forest-starpetal",
    canonicalId: "r1:greenhouse:enchanted-forest:medium:003",
    sourceVersion: "5e43a890091033b49937d9ae56145cc64829356e09254904b689178b8e81af6f",
    placementContractSha256: "67a0820832f28694fab083d3d54b925beff03c29ae62ad24ab97d00861ebae95",
    building: "Starpetal Double-Garden Orchidarium",
    recordKind: "inventory",
    extents: {"x":64,"z":65},
    fixtures: [
      {"at":[30,1,8],"asset":"pack4:059","numericId":172,"orientation":0},
      {"at":[10,1,28],"asset":"pack4:059","numericId":172,"orientation":0},
      {"at":[51,1,35],"asset":"pack4:059","numericId":172,"orientation":0},
      {"at":[42,1,55],"asset":"pack4:059","numericId":172,"orientation":0},
      {"at":[57,1,14],"asset":"pack4:059","numericId":172,"orientation":0}
    ],
    inspectionStations: [
      {"fixture":2,"waypoint":0,"room":"east-spore-and-root-hall","label":"sealed-spore-packets"},
      {"fixture":0,"waypoint":46,"room":"north-twilight-archive","label":"empty-silverleaf-counter"}
    ],
    publicCell: [29,1,9],
    floor: 3,
    routeOffset: [[50.5,1,35.5],[49.5,1,35.5],[48.5,1,35.5],[47.5,1,35.5],[46.5,1,35.5],[45.5,1,35.5],[44.5,1,35.5],[43.5,1,35.5],[43.5,1,34.5],[43.5,1,33.5],[43.5,1,32.5],[43.5,1,31.5],[43.5,1,30.5],[42.5,1,30.5],[41.5,1,30.5],[40.5,1,30.5],[39.5,1,30.5],[38.5,1,30.5],[37.5,1,30.5],[36.5,1,30.5],[35.5,1,30.5],[34.5,1,30.5],[33.5,1,30.5],[32.5,1,30.5],[31.5,1,30.5],[30.5,1,30.5],[30.5,1,29.5],[30.5,1,28.5],[30.5,1,27.5],[30.5,1,26.5],[30.5,1,25.5],[30.5,1,24.5],[30.5,1,23.5],[30.5,1,22.5],[30.5,1,21.5],[30.5,1,20.5],[30.5,1,19.5],[30.5,1,18.5],[30.5,1,17.5],[30.5,1,16.5],[30.5,1,15.5],[30.5,1,14.5],[30.5,1,13.5],[30.5,1,12.5],[30.5,1,11.5],[30.5,1,10.5],[30.5,1,9.5]],
  }),
  inspection({
    key: "mountain-slatefern",
    canonicalId: "r1:greenhouse:mountain:small:004",
    sourceVersion: "4e9574cc10897cd3856b4ad5cd8bd2fa0e92cda1dbc01651dbb29f212bb12d56",
    placementContractSha256: "49e3aa0111ed7158a8d22380c88a36091907893e188dc0802ba9919ab3669cb1",
    building: "Slatefern Tallglass Switchback Conservatory",
    recordKind: "inventory",
    extents: {"x":45,"z":97},
    fixtures: [
      {"at":[19,1,6],"asset":"pack4:059","numericId":172,"orientation":0},
      {"at":[7,1,15],"asset":"pack4:059","numericId":172,"orientation":0},
      {"at":[29,1,17],"asset":"pack4:059","numericId":172,"orientation":0},
      {"at":[13,1,34],"asset":"pack4:059","numericId":172,"orientation":0},
      {"at":[6,1,46],"asset":"pack4:059","numericId":172,"orientation":0},
      {"at":[32,1,44],"asset":"pack4:059","numericId":172,"orientation":0},
      {"at":[17,1,55],"asset":"pack4:059","numericId":172,"orientation":0}
    ],
    inspectionStations: [
      {"fixture":4,"waypoint":0,"room":"rear stores and records","label":"wave12-greenhouse-inert-supply"},
      {"fixture":0,"waypoint":51,"room":"public forehall","label":"wave12-greenhouse-inert-inspection"}
    ],
    publicCell: [20,1,7],
    floor: 4,
    routeOffset: [[7.5,1,46.5],[8.5,1,46.5],[9.5,1,46.5],[10.5,1,46.5],[11.5,1,46.5],[12.5,1,46.5],[13.5,1,46.5],[14.5,1,46.5],[15.5,1,46.5],[15.5,1,45.5],[15.5,1,44.5],[15.5,1,43.5],[16.5,1,43.5],[16.5,1,42.5],[17.5,1,42.5],[18.5,1,42.5],[19.5,1,42.5],[19.5,1,41.5],[19.5,1,40.5],[19.5,1,39.5],[19.5,1,38.5],[19.5,1,37.5],[19.5,1,36.5],[19.5,1,35.5],[19.5,1,34.5],[19.5,1,33.5],[19.5,1,32.5],[19.5,1,31.5],[19.5,1,30.5],[19.5,1,29.5],[19.5,1,28.5],[19.5,1,27.5],[19.5,1,26.5],[19.5,1,25.5],[19.5,1,24.5],[19.5,1,23.5],[19.5,1,22.5],[19.5,1,21.5],[19.5,1,20.5],[19.5,1,19.5],[19.5,1,18.5],[19.5,1,17.5],[19.5,1,16.5],[19.5,1,15.5],[19.5,1,14.5],[19.5,1,13.5],[19.5,1,12.5],[19.5,1,11.5],[19.5,1,10.5],[19.5,1,9.5],[19.5,1,8.5],[19.5,1,7.5]],
  }),
  inspection({
    key: "snow-sleetgrove",
    canonicalId: "r1:farm-barn:snow:large:003",
    sourceVersion: "0156fc605d108838f8a4ff185e16f19f04b2ec60ee5ccbe0be8ee601a6426360",
    placementContractSha256: "722e42449ced8f79526d2cfd582c0db87297bcb07d2f9c00030b4f400dd678f5",
    building: "Sleetgrove Rafter-Lattice Winter Barn",
    recordKind: "storage",
    extents: {"x":79,"z":80},
    fixtures: [
      {"at":[61,1,40],"asset":"pack4:059","numericId":172,"orientation":0},
      {"at":[32,1,59],"asset":"pack4:059","numericId":172,"orientation":0},
      {"at":[52,1,60],"asset":"pack4:059","numericId":172,"orientation":0},
      {"at":[70,1,16],"asset":"pack4:059","numericId":172,"orientation":0}
    ],
    inspectionStations: [
      {"fixture":2,"waypoint":0,"room":"east-empty-seed-drying-hall","label":"inert-hay-hook"},
      {"fixture":3,"waypoint":60,"room":"east-empty-seed-drying-hall","label":"closed-winter-leaf-label"}
    ],
    publicCell: [69,1,17],
    floor: 3,
    routeOffset: [[53.5,1,60.5],[54.5,1,60.5],[55.5,1,60.5],[56.5,1,60.5],[57.5,1,60.5],[58.5,1,60.5],[59.5,1,60.5],[60.5,1,60.5],[61.5,1,60.5],[62.5,1,60.5],[63.5,1,60.5],[64.5,1,60.5],[65.5,1,60.5],[66.5,1,60.5],[66.5,1,59.5],[66.5,1,58.5],[66.5,1,57.5],[66.5,1,56.5],[67.5,1,56.5],[68.5,1,56.5],[69.5,1,56.5],[69.5,1,55.5],[69.5,1,54.5],[69.5,1,53.5],[69.5,1,52.5],[69.5,1,51.5],[69.5,1,50.5],[69.5,1,49.5],[69.5,1,48.5],[69.5,1,47.5],[69.5,1,46.5],[69.5,1,45.5],[69.5,1,44.5],[69.5,1,43.5],[69.5,1,42.5],[69.5,1,41.5],[69.5,1,40.5],[69.5,1,39.5],[69.5,1,38.5],[69.5,1,37.5],[69.5,1,36.5],[69.5,1,35.5],[69.5,1,34.5],[69.5,1,33.5],[69.5,1,32.5],[69.5,1,31.5],[69.5,1,30.5],[69.5,1,29.5],[69.5,1,28.5],[69.5,1,27.5],[69.5,1,26.5],[69.5,1,25.5],[69.5,1,24.5],[69.5,1,23.5],[70.5,1,23.5],[70.5,1,22.5],[70.5,1,21.5],[70.5,1,20.5],[70.5,1,19.5],[70.5,1,18.5],[70.5,1,17.5]],
  }),
  inspection({
    key: "enchanted-forest-glimmerroot",
    canonicalId: "r1:farm-barn:enchanted-forest:large:002",
    sourceVersion: "f6c485162c39f96662856043fe2532e835ed1f85a263d449e33004ab8ecfa544",
    placementContractSha256: "1bba758dfc2fb455349b1ff8891235cda913aa508eb4683f4e3cc18d2fcc76cd",
    building: "Glimmerroot Staggered Canopy Barn",
    recordKind: "inventory",
    extents: {"x":45,"z":49},
    fixtures: [
      {"at":[16,1,5],"asset":"pack4:059","numericId":172,"orientation":0},
      {"at":[26,1,5],"block":4},
      {"at":[5,1,20],"block":4},
      {"at":[39,1,19],"asset":"pack4:059","numericId":172,"orientation":0},
      {"at":[20,1,26],"block":4},
      {"at":[21,1,38],"block":4},
      {"at":[17,1,6],"asset":"pack2:013","numericId":59,"orientation":0,"pack2":true}
    ],
    inspectionStations: [
      {"fixture":3,"waypoint":0,"room":"east-high-coppice-loft","label":"dry-seed-counter"},
      {"fixture":0,"waypoint":35,"room":"front-hollow-tree-loading","label":"disused-root-crate"}
    ],
    publicCell: [15,1,6],
    floor: 3,
    routeOffset: [[39.5,1,18.5],[38.5,1,18.5],[37.5,1,18.5],[36.5,1,18.5],[35.5,1,18.5],[34.5,1,18.5],[34.5,1,17.5],[34.5,1,16.5],[34.5,1,15.5],[34.5,1,14.5],[34.5,1,13.5],[34.5,1,12.5],[33.5,1,12.5],[33.5,1,11.5],[32.5,1,11.5],[31.5,1,11.5],[30.5,1,11.5],[29.5,1,11.5],[28.5,1,11.5],[27.5,1,11.5],[26.5,1,11.5],[25.5,1,11.5],[24.5,1,11.5],[23.5,1,11.5],[22.5,1,11.5],[21.5,1,11.5],[20.5,1,11.5],[19.5,1,11.5],[18.5,1,11.5],[17.5,1,11.5],[16.5,1,11.5],[16.5,1,10.5],[16.5,1,9.5],[16.5,1,8.5],[16.5,1,7.5],[16.5,1,6.5]],
  }),
  inspection({
    key: "mountain-skyterrace",
    canonicalId: "r1:greenhouse:mountain:large:002",
    sourceVersion: "c31d71fb58035b50155bd2dfc6d8b9d5208d06bfdd13be30223f35c4ae42a031",
    placementContractSha256: "e2d499ec9c4d7d6f878b4b39aabbf4da7f20aa0bffaa1aa349bc7e8813a6a608",
    building: "Skyterrace Seven-Range Cliff Conservatory",
    recordKind: "inventory",
    extents: {"x":48,"z":53},
    fixtures: [
      {"at":[22,1,5],"asset":"pack4:059","numericId":172,"orientation":0},
      {"at":[30,1,5],"block":4},
      {"at":[6,1,22],"asset":"pack4:059","numericId":172,"orientation":0},
      {"at":[39,1,21],"block":4},
      {"at":[21,1,26],"block":4},
      {"at":[36,1,35],"block":4},
      {"at":[23,1,46],"block":4},
      {"at":[8,1,42],"block":4},
      {"at":[27,1,7],"asset":"pack1:006","numericId":14,"orientation":0}
    ],
    inspectionStations: [
      {"fixture":2,"waypoint":0,"room":"west-long-stone-greenhouse","label":"dry-cliff-planter"},
      {"fixture":0,"waypoint":31,"room":"front-cliff-seed-exhibition","label":"mountain-seed-catalogue"}
    ],
    publicCell: [23,1,6],
    floor: 3,
    routeOffset: [[7.5,1,22.5],[8.5,1,22.5],[9.5,1,22.5],[10.5,1,22.5],[11.5,1,22.5],[12.5,1,22.5],[13.5,1,22.5],[13.5,1,21.5],[13.5,1,20.5],[13.5,1,19.5],[13.5,1,18.5],[13.5,1,17.5],[13.5,1,16.5],[13.5,1,15.5],[13.5,1,14.5],[14.5,1,14.5],[14.5,1,13.5],[15.5,1,13.5],[16.5,1,13.5],[16.5,1,12.5],[17.5,1,12.5],[17.5,1,11.5],[18.5,1,11.5],[19.5,1,11.5],[20.5,1,11.5],[21.5,1,11.5],[22.5,1,11.5],[22.5,1,10.5],[22.5,1,9.5],[22.5,1,8.5],[22.5,1,7.5],[22.5,1,6.5]],
  }),
  inspection({
    key: "snow-bridgefrost",
    canonicalId: "r1:greenhouse:snow:large:001",
    sourceVersion: "d431cadd1e0d9da8cdf47b0c09f043dc00ec4d9d58d21e3e6ce29f581ba7cfa7",
    placementContractSha256: "bc862c671e4b7dac402b0b14de2fbae9c7462f8c70b3be5c6de1a0c80b2a5f51",
    building: "Bridgefrost H-Bridge Seed Conservatory",
    recordKind: "inventory",
    extents: {"x":35,"z":41},
    fixtures: [
      {"at":[6,1,6],"asset":"pack4:059","numericId":172,"orientation":0},
      {"at":[6,1,27],"block":4},
      {"at":[16,1,19],"block":4},
      {"at":[28,1,7],"asset":"pack4:059","numericId":172,"orientation":0},
      {"at":[27,1,30],"block":4}
    ],
    inspectionStations: [
      {"fixture":3,"waypoint":0,"room":"eastern-winter-tool-and-nursery","label":"snow-seed-bin"},
      {"fixture":0,"waypoint":49,"room":"western-long-seed-winterhouse","label":"unpowered-winter-storage"}
    ],
    publicCell: [7,1,7],
    floor: 3,
    routeOffset: [[27.5,1,7.5],[26.5,1,7.5],[25.5,1,7.5],[24.5,1,7.5],[24.5,1,8.5],[24.5,1,9.5],[24.5,1,10.5],[24.5,1,11.5],[24.5,1,12.5],[24.5,1,13.5],[24.5,1,14.5],[24.5,1,15.5],[24.5,1,16.5],[24.5,1,17.5],[24.5,1,18.5],[24.5,1,19.5],[24.5,1,20.5],[23.5,1,20.5],[22.5,1,20.5],[21.5,1,20.5],[20.5,1,20.5],[19.5,1,20.5],[18.5,1,20.5],[17.5,1,20.5],[17.5,1,21.5],[16.5,1,21.5],[15.5,1,21.5],[14.5,1,21.5],[13.5,1,21.5],[12.5,1,21.5],[12.5,1,20.5],[11.5,1,20.5],[10.5,1,20.5],[9.5,1,20.5],[8.5,1,20.5],[7.5,1,20.5],[6.5,1,20.5],[6.5,1,19.5],[6.5,1,18.5],[6.5,1,17.5],[6.5,1,16.5],[6.5,1,15.5],[6.5,1,14.5],[6.5,1,13.5],[6.5,1,12.5],[6.5,1,11.5],[6.5,1,10.5],[6.5,1,9.5],[6.5,1,8.5],[6.5,1,7.5]],
  }),
]);

const greenhousePostRolePins=Object.freeze([{"id":"r1:greenhouse:mountain:large:002","old":"c31d71fb58035b50155bd2dfc6d8b9d5208d06bfdd13be30223f35c4ae42a031","oldContract":"e2d499ec9c4d7d6f878b4b39aabbf4da7f20aa0bffaa1aa349bc7e8813a6a608","sourceVersion":"5f6d394b0d6e0c157ce11d34fc452d169d620a6b19e8d82cd518c93895cda4d9","placementContractSha256":"8e3b391757485a408e4d80d086f1f458819588a79e295352ae492f9161749b05"},{"id":"r1:greenhouse:snow:large:001","old":"d431cadd1e0d9da8cdf47b0c09f043dc00ec4d9d58d21e3e6ce29f581ba7cfa7","oldContract":"bc862c671e4b7dac402b0b14de2fbae9c7462f8c70b3be5c6de1a0c80b2a5f51","sourceVersion":"6ccbb17bb0381da85314fc2dd7c01f63d20c2ec1c938817260be0d3603bbf246","placementContractSha256":"787cf33f97f2318b28372186105613cbef4d2f1121bc38c5f68dd89afe31a520"}]);
export const originalInventoryInspections=Object.freeze([...historicalInventoryInspections,...greenhousePostRolePins.map(p=>{const row=historicalInventoryInspections.find(r=>r.canonicalId===p.id&&r.sourceVersion===p.old&&r.placementContractSha256===p.oldContract);if(!row)throw Error('Missing exact original greenhouse inventory role');return freeze({...row,sourceVersion:p.sourceVersion,placementContractSha256:p.placementContractSha256,priorRoleCredit:false,priorPlacementCredit:false});})]);
export function inventoryInspectionFor(plot) {
  return originalInventoryInspections.find(p => p.canonicalId === plot?.canonicalId &&
    p.sourceVersion === plot.sourceVersion && p.turns === plot.turns);
}
