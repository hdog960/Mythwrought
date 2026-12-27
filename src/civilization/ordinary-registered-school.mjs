import { runtimeSectionForY } from '../world-height.mjs';
import { fitAuthoredWorkerDoorway } from './worker-doorway-course.mjs';
import { createM7MobCollisionReader } from '../mobs/ecosystem-world-geometry.mjs';
import { createWorldQuery } from '../mobs/world-query.mjs';
import { ELDERWOOD_WORKERS } from '../world-ascension/aetherwilds-workplace-actors.mjs';
import { BLOCK } from '../voxel.mjs';
import { WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR as generator } from '../environment-ground.mjs';
import { mountainV8DatabaseFactory } from '../manual-biomes/mountain-v8-isolated-storage.mjs';
import { housePositions, resolveHearthCell } from './hearth-materializer.mjs';
import { originalInstitutionPlacement } from './original-institution.mjs';
import { inspectOriginalGroundedInstitutionCourse } from './original-library-course.mjs';
import { matchesServiceFloor } from './grounded-service-visit.mjs';
import { openStaffedSchool } from './staffed-school.mjs';
import { settlementClassForSite, settlementLandmarkId } from './settlement-identity.mjs';
import { settlementBiomeAt, settlementRegionContains } from './site-discovery.mjs';
import { readVillageCohortPlacements, villagePlacementReceiptReference, villagePlacementReceiptRoute } from './placement-stage.mjs';
import { VILLAGE_ROAD_PAVING_ID } from './village-road.mjs';

const versions = new Map([
  ["r4:schoolhouse:enchanted-forest:large:04","06393b0d4a37f3d15eab784f2ba85631bf789259e1b643245d34457aad82d605"],
  ["r4:schoolhouse:mountain:medium:02","17ce06edced31f6c8acd5866f7dbe038d6f07a2ef48150d710d39be2ffe1a501"],
  ["r4:schoolhouse:mountain:large:01","3db6bc66a90c46f9a6b5cc4743caf650667f6c4c3cda5215e0439058bf762370"],
  ["r4:schoolhouse:desert:large:04","19b4885680c9c32b6a1855b3fac4b2232e06c4f306d73db562c99d2c36744b57"],
  ["r4:schoolhouse:snow:large:02","ff0f849c1c1a8ef53555185adb41bb3785a1e5e70e57c5c764d98190f5c6cc09"],
  ["r4:schoolhouse:snow:large:01","e115ab05c050bd823294e1e63913793418b2bbaab5485b7aaf95a3f2e42a424a"],
  ["r4:schoolhouse:desert:medium:02","12bb9525eff083b537f219cbc92bcce9f1a4dbdc4203da03c5e49ef0b63832a5"],
  ["r4:schoolhouse:temperate:large:01","f7782efb9a22bfcb5796df02b5a7c9fd800a9f7f0a67eada05b98a50e3992df6"],
  ["r4:schoolhouse:enchanted-forest:large:01","397541cb68708068eaa4555734b54edd9bf691b65d3d373e74b54931e3ba0a99"],
  ["r4:schoolhouse:snow:medium:04","a6a34341684c9280c92cdb58a21c7306b6d17fbad9b105d896534a60957342df"],
  ["r4:schoolhouse:enchanted-forest:medium:02","2600d424c25f1361b588c07634cb254d0cc6a7375432e33d7b913e69845d2005"],
  ["r4:schoolhouse:temperate:medium:02","a88be4f05db672958598453584cb766cd43d8cd3aee8c81eb91be987969a77f8"],
  ["r4:schoolhouse:mountain:small:02","b0a8003344c4528f0e941bc6df9abb69698b6e00e4ebdb71e4de5f39cba316d4"],
  ["r4:schoolhouse:snow:small:02","9b673919b476bc79a71cd90a73a317b7327bbb5cc8b5bc397e30edcc05bdae3e"],
  ["r4:schoolhouse:enchanted-forest:small:01","85422b7bcd62719e399c2e62ba3b4658f3cb3d24b6c4d954eec07b13d50f129f"],
  ["r4:schoolhouse:mountain:medium:01","adffae368d2c4e24e88eb1bee281a09adf53d1f180359c012b54f9694df22e20"],
  ["r4:schoolhouse:snow:medium:01","c2bc8a2f95ed3270456ee63bc561349e874c1ba006fb54a1f12d1ca4a37ff3e2"],
  ["r4:schoolhouse:enchanted-forest:medium:01","0719a8fbc8ec56534a9ca4712e14b94916c70280986a31fd254898c5fe5c8aaf"],
  ["r4:schoolhouse:temperate:small:02","b7f45e751501e7bb7061dc9a432fb4e8d1fbe2781cb126ade852166d374a553a"],
  ["r4:schoolhouse:enchanted-forest:small:02","bf5a68b04d66ad6a4e4d1edcce320ca58111b8ec89344642ffa25480c3a6ddc1"],
  ["r4:schoolhouse:mountain:small:01","e63899c9a4f85f9ab708a4fa703e596aaa1f17391759ababa09cd36151f0bbc0"],
  ["r4:schoolhouse:temperate:medium:01","0d6a41f713622607cf6c177324349370d3f6919de838143745b98503b2dc6feb"],
  ["r4:schoolhouse:snow:small:01","87d28bc2cbbd762b898d50d534403f0bb21408d377389a1b223d82f8fa4faddf"],
  ["r4:schoolhouse:temperate:small:01","5f4ada121937a61ef813dc0aaf0d5c2a4db168d7f30023e079e8906c35f42766"],
  ["r4:schoolhouse:temperate:large:02","f0c233a6a6ee5adf5f77e38027f0309fe2e5ba11ae80d7902dd85c76fdf15b6c"],
  ["r4:schoolhouse:mountain:large:04","743553ec490c64447881a1d11a4dd79c8884ad7f7b5a77086511d99d783bacc4"],
  ['r4:schoolhouse:desert:small:01', 'e39f70b11eb10f5e28e68b64258338fd967d324013ad90f8e18f76cc926052a2'],
  ['r4:schoolhouse:desert:small:02', 'c3fda9217a84b479ecb9d289e970fb077f59393ae3692cbd4a617c21cd0f6b8e'],
]);
const authored = new Map([
  ["r4:schoolhouse:enchanted-forest:large:04",{"digest":"c2102647d28ecdfad0b12fb983496f12419abfa53bf22679424dcbb9443f9123","course":[[50.5,2,9.5],[50.5,2,10.5],[50.5,2,11.5],[50.5,2,12.5],[50.5,2,13.5],[50.5,2,14.5],[50.5,2,15.5],[50.5,2,16.5],[50.5,2,17.5],[50.5,2,18.5],[50.5,2,19.5],[50.5,2,20.5],[50.5,2,21.5],[50.5,2,22.5],[50.5,2,23.5],[49.5,2,23.5],[48.5,2,23.5],[47.5,2,23.5],[46.5,2,23.5],[45.5,2,23.5],[44.5,2,23.5],[43.5,2,23.5],[42.5,2,23.5],[41.5,2,23.5],[40.5,2,23.5],[39.5,2,23.5],[38.5,2,23.5],[37.5,2,23.5],[36.5,2,23.5],[35.5,2,23.5],[34.5,2,23.5]],"doorway":null,"settlement":"town"}],
  ["r4:schoolhouse:mountain:medium:02",{"digest":"e6faa0b9f3e47d1ea695a377d981bb0da27552ad0fe1db7b715b7b390d16b7f5","course":[[39.5,2,9.5],[39.5,2,10.5],[39.5,2,11.5],[39.5,2,12.5],[39.5,2,13.5],[39.5,2,14.5],[39.5,2,15.5],[39.5,2,16.5],[39.5,2,17.5],[39.5,2,18.5],[39.5,2,19.5],[39.5,2,20.5],[39.5,2,21.5],[38.5,2,21.5],[37.5,2,21.5],[36.5,2,21.5],[35.5,2,21.5],[34.5,2,21.5],[33.5,2,21.5],[32.5,2,21.5],[31.5,2,21.5],[30.5,2,21.5],[29.5,2,21.5],[28.5,2,21.5],[27.5,2,21.5],[26.5,2,21.5],[25.5,2,21.5],[24.5,2,21.5],[23.5,2,21.5],[22.5,2,21.5],[21.5,2,21.5],[20.5,2,21.5],[19.5,2,21.5]],"doorway":{"kind":"door","at":[35,2,21],"facing":"east","plannedClosure":"pack2:020"}}],
  ["r4:schoolhouse:mountain:large:01",{"digest":"decf94acf679d5aeb6d4281f5cb197ac20db288e61dc390f74b490b9f1e7d077","course":[[32.5,2,7.5],[32.5,2,8.5],[32.5,2,9.5],[32.5,2,10.5],[32.5,2,11.5],[32.5,2,12.5],[32.5,2,13.5],[32.5,2,14.5],[32.5,2,15.5],[32.5,2,16.5],[31.5,2,16.5],[30.5,2,16.5],[29.5,2,16.5],[28.5,2,16.5],[27.5,2,16.5],[26.5,2,16.5],[25.5,2,16.5],[24.5,2,16.5],[23.5,2,16.5],[22.5,2,16.5],[21.5,2,16.5],[20.5,2,16.5],[19.5,2,16.5],[18.5,2,16.5],[17.5,2,16.5],[16.5,2,16.5],[15.5,2,16.5],[14.5,2,16.5],[13.5,2,16.5],[12.5,2,16.5]],"doorway":null,"settlement":"town"}],
  ["r4:schoolhouse:desert:large:04",{"digest":"023ca696f99d8770ecaeedb0227f72e58fd02de80ea2cfd523763f60ec8f047c","course":[[49.5,2,7.5],[49.5,2,8.5],[49.5,2,9.5],[49.5,2,10.5],[49.5,2,11.5],[49.5,2,12.5],[49.5,2,13.5],[49.5,2,14.5],[49.5,2,15.5],[49.5,2,16.5],[48.5,2,16.5],[47.5,2,16.5],[46.5,2,16.5],[45.5,2,16.5],[44.5,2,16.5],[43.5,2,16.5],[43.5,2,17.5],[43.5,2,18.5],[43.5,2,19.5],[43.5,2,20.5],[42.5,2,20.5],[41.5,2,20.5],[40.5,2,20.5],[39.5,2,20.5],[38.5,2,20.5],[37.5,2,20.5],[36.5,2,20.5],[35.5,2,20.5],[34.5,2,20.5],[33.5,2,20.5],[32.5,2,20.5],[31.5,2,20.5],[30.5,2,20.5],[29.5,2,20.5],[28.5,2,20.5],[27.5,2,20.5],[26.5,2,20.5],[25.5,2,20.5],[24.5,2,20.5],[23.5,2,20.5],[22.5,2,20.5],[21.5,2,20.5],[20.5,2,20.5],[19.5,2,20.5],[19.5,2,19.5],[18.5,2,19.5],[17.5,2,19.5],[17.5,2,18.5],[16.5,2,18.5],[16.5,2,17.5],[15.5,2,17.5],[14.5,2,17.5],[13.5,2,17.5]],"doorway":{"kind":"door","at":[44,2,16],"facing":"east","plannedClosure":"pack2:020"},"settlement":"town"}],
  ["r4:schoolhouse:snow:large:02",{"digest":"a3032b28c4ee72d4eb963a7053d9a5da6b0d07da5c1b4bf10a4f2ac47e8582b8","course":[[43.5,2,9.5],[43.5,2,10.5],[43.5,2,11.5],[43.5,2,12.5],[43.5,2,13.5],[43.5,2,14.5],[43.5,2,15.5],[43.5,2,16.5],[43.5,2,17.5],[43.5,2,18.5],[43.5,2,19.5],[43.5,2,20.5],[43.5,2,21.5],[42.5,2,21.5],[41.5,2,21.5],[40.5,2,21.5],[39.5,2,21.5],[38.5,2,21.5],[37.5,2,21.5],[37.5,2,22.5],[37.5,2,23.5],[36.5,2,23.5],[35.5,2,23.5],[34.5,2,23.5],[33.5,2,23.5],[32.5,2,23.5],[31.5,2,23.5],[30.5,2,23.5],[29.5,2,23.5],[28.5,2,23.5],[27.5,2,23.5],[26.5,2,23.5],[25.5,2,23.5],[24.5,2,23.5],[23.5,2,23.5],[22.5,2,23.5],[21.5,2,23.5],[20.5,2,23.5],[19.5,2,23.5]],"doorway":{"kind":"door","at":[38,2,21],"facing":"east","plannedClosure":"pack2:020"},"settlement":"town"}],
  ["r4:schoolhouse:snow:large:01",{"digest":"b58fe741b46110a20ef7916aad716e216f06b0e557fb81d3a67b58e7ffea3b17","course":[[34.5,2,8.5],[34.5,2,9.5],[34.5,2,10.5],[34.5,2,11.5],[34.5,2,12.5],[34.5,2,13.5],[34.5,2,14.5],[34.5,2,15.5],[34.5,2,16.5],[33.5,2,16.5],[32.5,2,16.5],[31.5,2,16.5],[30.5,2,16.5],[29.5,2,16.5],[29.5,2,17.5],[28.5,2,17.5],[27.5,2,17.5],[26.5,2,17.5],[25.5,2,17.5],[24.5,2,17.5],[23.5,2,17.5],[22.5,2,17.5],[21.5,2,17.5],[20.5,2,17.5],[19.5,2,17.5],[18.5,2,17.5],[17.5,2,17.5],[16.5,2,17.5],[15.5,2,17.5],[14.5,2,17.5]],"doorway":{"kind":"door","at":[30,2,16],"facing":"east","plannedClosure":"pack2:020"},"settlement":"town"}],
  ["r4:schoolhouse:desert:medium:02",{"digest":"075e84316db0af43140cb0d1cf50f9a2d46568094b5bfeb51ae3da212fed4f4f","course":[[34.5,2,8.5],[34.5,2,9.5],[34.5,2,10.5],[34.5,2,11.5],[34.5,2,12.5],[34.5,2,13.5],[34.5,2,14.5],[34.5,2,15.5],[34.5,2,16.5],[34.5,2,17.5],[34.5,2,18.5],[33.5,2,18.5],[32.5,2,18.5],[31.5,2,18.5],[30.5,2,18.5],[29.5,2,18.5],[28.5,2,18.5],[27.5,2,18.5],[26.5,2,18.5],[25.5,2,18.5],[24.5,2,18.5],[23.5,2,18.5],[22.5,2,18.5],[21.5,2,18.5],[20.5,2,18.5],[19.5,2,18.5],[18.5,2,18.5],[17.5,2,18.5]],"doorway":{"kind":"door","at":[29,2,18],"facing":"east","plannedClosure":"pack2:020"},"settlement":"town"}],
  ["r4:schoolhouse:temperate:large:01",{"digest":"cf9c3cf21abe8eec6d6308202069790dbb1e7bd034017686abade7d6abc03d36","course":[[31.5,2,7.5],[31.5,2,8.5],[31.5,2,9.5],[31.5,2,10.5],[31.5,2,11.5],[31.5,2,12.5],[31.5,2,13.5],[31.5,2,14.5],[31.5,2,15.5],[30.5,2,15.5],[29.5,2,15.5],[28.5,2,15.5],[27.5,2,15.5],[26.5,2,15.5],[25.5,2,15.5],[24.5,2,15.5],[23.5,2,15.5],[22.5,2,15.5],[21.5,2,15.5],[20.5,2,15.5],[19.5,2,15.5],[18.5,2,15.5],[17.5,2,15.5],[16.5,2,15.5],[15.5,2,15.5],[14.5,2,15.5],[13.5,2,15.5],[12.5,2,15.5]],"doorway":null,"settlement":"town"}],
  ["r4:schoolhouse:enchanted-forest:large:01",{"digest":"e2ba8c6571a767e1782164ab403ed3c6093df1a3d6c7e59666de530b32d18914","course":[[28.5,2,6.5],[28.5,2,7.5],[28.5,2,8.5],[28.5,2,9.5],[28.5,2,10.5],[28.5,2,11.5],[28.5,2,12.5],[27.5,2,12.5],[26.5,2,12.5],[25.5,2,12.5],[24.5,2,12.5],[23.5,2,12.5],[22.5,2,12.5],[21.5,2,12.5],[20.5,2,12.5],[19.5,2,12.5],[18.5,2,12.5],[17.5,2,12.5],[16.5,2,12.5],[15.5,2,12.5],[14.5,2,12.5],[13.5,2,12.5],[12.5,2,12.5],[12.5,2,13.5],[11.5,2,13.5],[10.5,2,13.5]],"doorway":null,"settlement":"town"}],
  ["r4:schoolhouse:snow:medium:04",{"digest":"c3ba386435ea69ec9f7fd35bd599a035137ad722468c9c4a8d4d2aec3a29bff4","course":[[39.5,2,7.5],[39.5,2,8.5],[39.5,2,9.5],[39.5,2,10.5],[39.5,2,11.5],[39.5,2,12.5],[39.5,2,13.5],[39.5,2,14.5],[39.5,2,15.5],[39.5,2,16.5],[39.5,2,17.5],[39.5,2,18.5],[39.5,2,19.5],[39.5,2,20.5],[38.5,2,20.5],[37.5,2,20.5],[36.5,2,20.5],[35.5,2,20.5],[34.5,2,20.5],[33.5,2,20.5],[32.5,2,20.5],[31.5,2,20.5],[30.5,2,20.5],[29.5,2,20.5],[28.5,2,20.5],[27.5,2,20.5],[26.5,2,20.5],[26.5,2,19.5],[26.5,2,18.5],[26.5,2,17.5],[25.5,2,17.5],[25.5,2,16.5],[24.5,2,16.5],[24.5,2,15.5],[24.5,2,14.5],[24.5,2,13.5],[24.5,2,12.5],[24.5,2,11.5],[24.5,2,10.5],[23.5,2,10.5],[22.5,2,10.5],[21.5,2,10.5],[20.5,2,10.5],[19.5,2,10.5],[18.5,2,10.5],[17.5,2,10.5]],"doorway":{"kind":"door","at":[27,2,20],"facing":"east","plannedClosure":"pack2:020"}}],
  ["r4:schoolhouse:enchanted-forest:medium:02",{"digest":"f35db4448995eef4451f3e85ad2316db4038f007ede27e831314337bb2c18167","course":[[32.5,2,9.5],[32.5,2,10.5],[32.5,2,11.5],[32.5,2,12.5],[32.5,2,13.5],[32.5,2,14.5],[32.5,2,15.5],[32.5,2,16.5],[32.5,2,17.5],[32.5,2,18.5],[32.5,2,19.5],[31.5,2,19.5],[30.5,2,19.5],[29.5,2,19.5],[28.5,2,19.5],[27.5,2,19.5],[26.5,2,19.5],[25.5,2,19.5],[24.5,2,19.5],[23.5,2,19.5],[22.5,2,19.5],[21.5,2,19.5],[20.5,2,19.5],[19.5,2,19.5],[18.5,2,19.5],[17.5,2,19.5],[16.5,2,19.5],[15.5,2,19.5]],"doorway":{"kind":"door","at":[28,2,19],"facing":"east","plannedClosure":"pack2:020"}}],
  ["r4:schoolhouse:temperate:medium:02",{"digest":"5ffc9f99a2c5b151051cee6b51bc1a5d9c8aec521d0fb51ddf6d52e26aed9698","course":[[32.5,2,8.5],[32.5,2,9.5],[32.5,2,10.5],[32.5,2,11.5],[32.5,2,12.5],[32.5,2,13.5],[32.5,2,14.5],[32.5,2,15.5],[32.5,2,16.5],[32.5,2,17.5],[31.5,2,17.5],[30.5,2,17.5],[29.5,2,17.5],[28.5,2,17.5],[27.5,2,17.5],[26.5,2,17.5],[25.5,2,17.5],[25.5,2,16.5],[24.5,2,16.5],[23.5,2,16.5],[22.5,2,16.5],[21.5,2,16.5],[20.5,2,16.5],[19.5,2,16.5],[18.5,2,16.5],[17.5,2,16.5],[16.5,2,16.5],[15.5,2,16.5],[14.5,2,16.5]],"doorway":{"kind":"door","at":[26,2,17],"facing":"east","plannedClosure":"pack2:020"}}],
  ["r4:schoolhouse:mountain:small:02",{"digest":"ad0594a203c4037b5cc57a3321c8153c556f93e372f75708cb8c2d59fe2c9f7c","course":[[27.5,2,8.5],[27.5,2,9.5],[27.5,2,10.5],[27.5,2,11.5],[27.5,2,12.5],[27.5,2,13.5],[27.5,2,14.5],[27.5,2,15.5],[27.5,2,16.5],[27.5,2,17.5],[27.5,2,18.5],[27.5,2,19.5],[27.5,2,20.5],[26.5,2,20.5],[25.5,2,20.5],[24.5,2,20.5],[23.5,2,20.5],[22.5,2,20.5],[22.5,2,21.5],[22.5,2,22.5],[21.5,2,22.5],[20.5,2,22.5],[19.5,2,22.5],[18.5,2,22.5],[17.5,2,22.5],[16.5,2,22.5],[15.5,2,22.5],[14.5,2,22.5],[13.5,2,22.5]],"doorway":{"kind":"door","at":[23,2,20],"facing":"east","plannedClosure":"pack2:020"}}],
  ["r4:schoolhouse:snow:small:02",{"digest":"c66bccf50d17e73d67c776fdf3082ecbfdf2f91367902dbb5136885275b2912a","course":[[29.5,2,8.5],[29.5,2,9.5],[29.5,2,10.5],[29.5,2,11.5],[29.5,2,12.5],[29.5,2,13.5],[29.5,2,14.5],[29.5,2,15.5],[29.5,2,16.5],[29.5,2,17.5],[29.5,2,18.5],[28.5,2,18.5],[27.5,2,18.5],[26.5,2,18.5],[25.5,2,18.5],[24.5,2,18.5],[23.5,2,18.5],[22.5,2,18.5],[21.5,2,18.5],[20.5,2,18.5],[19.5,2,18.5],[18.5,2,18.5],[17.5,2,18.5],[16.5,2,18.5],[15.5,2,18.5],[14.5,2,18.5]],"doorway":{"kind":"door","at":[25,2,18],"facing":"east","plannedClosure":"pack2:020"}}],
  ["r4:schoolhouse:enchanted-forest:small:01",{"digest":"72bdeea1a529921742043121960e43e799199cbd0f789f5af57aa624f3aba833","course":[[24.5,2,5.5],[24.5,2,6.5],[24.5,2,7.5],[24.5,2,8.5],[24.5,2,9.5],[23.5,2,9.5],[22.5,2,9.5],[21.5,2,9.5],[20.5,2,9.5],[19.5,2,9.5],[18.5,2,9.5],[17.5,2,9.5],[16.5,2,9.5],[15.5,2,9.5],[14.5,2,9.5],[13.5,2,9.5],[12.5,2,9.5],[11.5,2,9.5],[10.5,2,9.5],[9.5,2,9.5]],"doorway":null}],
  ["r4:schoolhouse:mountain:medium:01",{"digest":"9c7e42951133ec965e404e3cb86046fca21303e9f0f6e788f838afe0883f1a39","course":[[21.5,2,6.5],[21.5,2,7.5],[21.5,2,8.5],[21.5,2,9.5],[21.5,2,10.5],[21.5,2,11.5],[21.5,2,12.5],[21.5,2,13.5],[21.5,2,14.5],[21.5,2,15.5],[20.5,2,15.5],[19.5,2,15.5],[18.5,2,15.5],[17.5,2,15.5],[16.5,2,15.5],[15.5,2,15.5],[14.5,2,15.5],[13.5,2,15.5],[12.5,2,15.5],[11.5,2,15.5],[10.5,2,15.5]],"doorway":null}],
  ["r4:schoolhouse:snow:medium:01",{"digest":"50f70b33486ace1c6f329faf22210e8fbbdbf4986f04fd7c3102891f0e8e65b1","course":[[22.5,2,7.5],[22.5,2,8.5],[22.5,2,9.5],[22.5,2,10.5],[22.5,2,11.5],[22.5,2,12.5],[22.5,2,13.5],[22.5,2,14.5],[22.5,2,15.5],[22.5,2,16.5],[21.5,2,16.5],[20.5,2,16.5],[19.5,2,16.5],[18.5,2,16.5],[17.5,2,16.5],[16.5,2,16.5],[15.5,2,16.5],[14.5,2,16.5],[13.5,2,16.5],[12.5,2,16.5],[11.5,2,16.5],[10.5,2,16.5]],"doorway":null}],
  ["r4:schoolhouse:enchanted-forest:medium:01",{"digest":"1ee79a1557c0ddd007aa79ca5e793e02d2fde2c2de7267392143b25ae95d2440","course":[[23.5,2,20.5],[23.5,2,19.5],[23.5,2,18.5],[23.5,2,17.5],[23.5,2,16.5],[23.5,2,15.5],[23.5,2,14.5],[23.5,2,13.5],[23.5,2,12.5],[23.5,2,11.5],[23.5,2,10.5]],"doorway":null}],
  ["r4:schoolhouse:temperate:small:02",{"digest":"be63bda29815fb6e84fd4c41ea4989565d68ed026fe625ef545137eba8acb244","course":[[29.5,2,9.5],[29.5,2,10.5],[29.5,2,11.5],[29.5,2,12.5],[29.5,2,13.5],[29.5,2,14.5],[29.5,2,15.5],[29.5,2,16.5],[29.5,2,17.5],[29.5,2,18.5],[29.5,2,19.5],[28.5,2,19.5],[27.5,2,19.5],[26.5,2,19.5],[25.5,2,19.5],[24.5,2,19.5],[23.5,2,19.5],[23.5,2,20.5],[23.5,2,21.5],[23.5,2,22.5],[23.5,2,23.5],[23.5,2,24.5],[22.5,2,24.5],[21.5,2,24.5],[20.5,2,24.5],[19.5,2,24.5],[18.5,2,24.5],[17.5,2,24.5],[16.5,2,24.5],[15.5,2,24.5]],"doorway":{"kind":"door","at":[24,2,19],"facing":"east","plannedClosure":"pack2:020"}}],
  ["r4:schoolhouse:enchanted-forest:small:02",{"digest":"732c50989404922a70e5182f651cfdf1df3eafd88bc905c0fd9042caa73d0cc8","course":[[23.5,2,8.5],[23.5,2,9.5],[23.5,2,10.5],[23.5,2,11.5],[23.5,2,12.5],[23.5,2,13.5],[23.5,2,14.5],[23.5,2,15.5],[23.5,2,16.5],[22.5,2,16.5],[21.5,2,16.5],[20.5,2,16.5],[19.5,2,16.5],[18.5,2,16.5],[17.5,2,16.5],[16.5,2,16.5],[15.5,2,16.5],[14.5,2,16.5],[13.5,2,16.5],[12.5,2,16.5],[11.5,2,16.5]],"doorway":{"kind":"door","at":[20,2,16],"facing":"east","plannedClosure":"pack2:020"}}],
  ["r4:schoolhouse:mountain:small:01",{"digest":"3fd1f3c05d81ef61a1f344bc2570a9f9d950e74dad24bd791c0df7dea6c84fcc","course":[[11.5,2,6.5],[12.5,2,6.5],[13.5,2,6.5],[14.5,2,6.5],[15.5,2,6.5],[15.5,2,7.5],[15.5,2,8.5],[15.5,2,9.5],[15.5,2,10.5],[15.5,2,11.5],[15.5,2,12.5],[15.5,2,13.5],[16.5,2,13.5],[16.5,2,14.5],[17.5,2,14.5],[18.5,2,14.5],[19.5,2,14.5],[19.5,2,15.5],[19.5,2,16.5],[19.5,2,17.5]],"doorway":null}],
  ["r4:schoolhouse:temperate:medium:01",{"digest":"7dffc1115c56055b0794ba2d05e4c47c836ef8228cd7ee8629aaebf516e53751","course":[[20.5,2,6.5],[20.5,2,7.5],[20.5,2,8.5],[20.5,2,9.5],[20.5,2,10.5],[20.5,2,11.5],[20.5,2,12.5],[20.5,2,13.5],[20.5,2,14.5],[20.5,2,15.5],[19.5,2,15.5],[18.5,2,15.5],[17.5,2,15.5],[16.5,2,15.5],[15.5,2,15.5],[14.5,2,15.5],[13.5,2,15.5],[12.5,2,15.5],[11.5,2,15.5],[10.5,2,15.5],[9.5,2,15.5]],"doorway":null}],
  ["r4:schoolhouse:snow:small:01",{"digest":"e8918b964d25e764ef1cd6d72eaaaec364e8c3bbb612a6520d5b171f7885bfb8","course":[[17.5,2,6.5],[17.5,2,7.5],[17.5,2,8.5],[17.5,2,9.5],[17.5,2,10.5],[17.5,2,11.5],[17.5,2,12.5],[17.5,2,13.5],[16.5,2,13.5],[15.5,2,13.5],[14.5,2,13.5],[13.5,2,13.5],[12.5,2,13.5],[11.5,2,13.5],[10.5,2,13.5],[9.5,2,13.5],[8.5,2,13.5]],"doorway":null}],
  ["r4:schoolhouse:temperate:small:01",{"digest":"64d79c5bd38527bfc29c94056eba37d5eb34cd9a0dcd58faa1fe6c03b402544e","course":[[19.5,2,7.5],[19.5,2,8.5],[19.5,2,9.5],[19.5,2,10.5],[19.5,2,11.5],[19.5,2,12.5],[19.5,2,13.5],[19.5,2,14.5],[18.5,2,14.5],[17.5,2,14.5],[16.5,2,14.5],[15.5,2,14.5],[14.5,2,14.5],[13.5,2,14.5],[12.5,2,14.5],[11.5,2,14.5],[10.5,2,14.5],[9.5,2,14.5]],"doorway":null}],
  [
    "r4:schoolhouse:desert:small:01",
    {
      "digest": "f0fddd099c8982af39aa20a34635258ec6940d0eb574b238770e7b8a4541c316",
      "course": [
        [
          13.5,
          2,
          6.5
        ],
        [
          12.5,
          2,
          6.5
        ],
        [
          11.5,
          2,
          6.5
        ],
        [
          10.5,
          2,
          6.5
        ],
        [
          9.5,
          2,
          6.5
        ],
        [
          8.5,
          2,
          6.5
        ],
        [
          7.5,
          2,
          6.5
        ],
        [
          6.5,
          2,
          6.5
        ],
        [
          5.5,
          2,
          6.5
        ],
        [
          4.5,
          2,
          6.5
        ],
        [
          3.5,
          2,
          6.5
        ],
        [
          2.5,
          2,
          6.5
        ]
      ],
      "doorway": {
        "kind": "door",
        "at": [
          11,
          2,
          6
        ],
        "facing": "east",
        "plannedClosure": "pack2:020"
      }
    }
  ],
  ["r4:schoolhouse:temperate:large:02",{"digest":"608608bf62e4a47c95a16a56248b38aab640402fac2a3578b6b4d2047a9d211e","course":[[38.5,2,8.5],[38.5,2,9.5],[38.5,2,10.5],[37.5,2,10.5],[36.5,2,10.5],[35.5,2,10.5],[34.5,2,10.5],[33.5,2,10.5],[33.5,2,11.5],[33.5,2,12.5],[33.5,2,13.5],[33.5,2,14.5],[33.5,2,15.5],[33.5,2,16.5],[33.5,2,17.5],[33.5,2,18.5],[32.5,2,18.5],[31.5,2,18.5],[30.5,2,18.5],[29.5,2,18.5],[28.5,2,18.5],[27.5,2,18.5],[26.5,2,18.5],[25.5,2,18.5],[24.5,2,18.5],[23.5,2,18.5],[22.5,2,18.5],[21.5,2,18.5],[20.5,2,18.5],[19.5,2,18.5],[18.5,2,18.5],[17.5,2,18.5]],"doorway":null,"settlement":"town"}],
  ["r4:schoolhouse:mountain:large:04",{"digest":"561cfd406feeb4957bd2e132152eee44f28ac2b31dee10c3bf648cdcea3ad8ca","course":[[16.5,2,7.5],[17.5,2,7.5],[18.5,2,7.5],[19.5,2,7.5],[20.5,2,7.5],[21.5,2,7.5],[21.5,2,8.5],[21.5,2,9.5],[22.5,2,9.5],[22.5,2,10.5],[23.5,2,10.5],[24.5,2,10.5],[25.5,2,10.5],[26.5,2,10.5],[27.5,2,10.5],[28.5,2,10.5],[29.5,2,10.5],[30.5,2,10.5],[31.5,2,10.5],[32.5,2,10.5],[33.5,2,10.5],[34.5,2,10.5],[34.5,2,11.5],[34.5,2,12.5],[34.5,2,13.5],[34.5,2,14.5],[34.5,2,15.5]],"doorway":null,"settlement":"town"}],
  [
    "r4:schoolhouse:desert:small:02",
    {
      "digest": "1c47d7c8615be9e6a02f0a634f3c9f3994a2b6c32343f9610cbb69b64cf0629a",
      "course": [
        [
          26.5,
          2,
          8.5
        ],
        [
          26.5,
          2,
          9.5
        ],
        [
          26.5,
          2,
          10.5
        ],
        [
          26.5,
          2,
          11.5
        ],
        [
          26.5,
          2,
          12.5
        ],
        [
          26.5,
          2,
          13.5
        ],
        [
          26.5,
          2,
          14.5
        ],
        [
          26.5,
          2,
          15.5
        ],
        [
          26.5,
          2,
          16.5
        ],
        [
          26.5,
          2,
          17.5
        ],
        [
          26.5,
          2,
          18.5
        ],
        [
          26.5,
          2,
          19.5
        ],
        [
          25.5,
          2,
          19.5
        ],
        [
          24.5,
          2,
          19.5
        ],
        [
          23.5,
          2,
          19.5
        ],
        [
          22.5,
          2,
          19.5
        ],
        [
          21.5,
          2,
          19.5
        ],
        [
          20.5,
          2,
          19.5
        ],
        [
          19.5,
          2,
          19.5
        ],
        [
          18.5,
          2,
          19.5
        ],
        [
          17.5,
          2,
          19.5
        ],
        [
          16.5,
          2,
          19.5
        ],
        [
          15.5,
          2,
          19.5
        ],
        [
          14.5,
          2,
          19.5
        ],
        [
          13.5,
          2,
          19.5
        ],
        [
          12.5,
          2,
          19.5
        ]
      ],
      "doorway": {
        "kind": "door",
        "at": [
          23,
          2,
          19
        ],
        "facing": "east",
        "plannedClosure": "pack2:020"
      }
    }
  ]
]);
const nativeContracts = new Map([
  ["r4:schoolhouse:enchanted-forest:large:04","5cf71b6c05b1c9cf783940541b36d7bebc8a300be5acc6b57dfd0a6a4b48501b"],
  ["r4:schoolhouse:mountain:medium:02","38c2892287588eb165f68365d71e66c6576ea94e9bc2fdb75bff741f197acf8a"],
  ["r4:schoolhouse:mountain:large:01","37a5a05ed11c133cff52bd377115583f6b799bc6c897428d24a7b0ce2a631afb"],
  ["r4:schoolhouse:desert:large:04","d5f4cadbb39ad8c3f3d93a3d05b5ab46f5c5fef632f88711260a4831bcf03f2e"],
  ["r4:schoolhouse:snow:large:02","7cd494b3965d93231903715c090b9516ee5d1b5e32ce069d8ae1a60d12f92b08"],
  ["r4:schoolhouse:snow:large:01","8dfff2f151503fe7bf2c042be74ea68a93a4d04c9b20ecb425820a48d6bdc6f0"],
  ["r4:schoolhouse:desert:medium:02","09a1d1c2037f6c149e82d01a8ba32085df0658a1419aff3e8acb35d56d9cbd00"],
  ["r4:schoolhouse:temperate:large:01","8353f9bde298c3687935554215144284bc7fe370dd4c796049f08b31bbd46494"],
  ["r4:schoolhouse:enchanted-forest:large:01","c3b4283e358eb676d92bd7c49d8eaacbbe38cf57a6b0ff658b68dfefaaead3b1"],
  ["r4:schoolhouse:snow:medium:04","d83fa9f49c8a0ef7a580949ab44e37954984da0c0959dd079ebe4bc016ef4841"],
  ["r4:schoolhouse:enchanted-forest:medium:02","ba3c67b26772e8582039cb5bbbd5f92579d0a3327e2d81c12d721551a51f10c3"],
  ["r4:schoolhouse:temperate:medium:02","966526d8237873624893e39ffce0a3909c461e2346ecc0ffb293f6fdce748b58"],
  ["r4:schoolhouse:mountain:small:02","05a8bd1c5ab0c90936a8aa9c7e937d3b2c18b3ad5b7a176868596af3c8a564d7"],
  ["r4:schoolhouse:snow:small:02","09e908bd816b61b54aec0fe0e35860e4e4e716ada6f839415382e51c414174f6"],
  ["r4:schoolhouse:enchanted-forest:small:01","375ef299552c30c8a880df450aee4a721d3eb1e66cc1c37084696b6f18d1b8dd"],
  ["r4:schoolhouse:mountain:medium:01","9594e78d77bd0f0f79a12fb07634468535e1ddf0d92e2058ee8d4b1c2145247d"],
  ["r4:schoolhouse:snow:medium:01","b558269539f3959ec2de4bb59ae7eecc57b08e52896d5378a8a5d8e8ffcf9b1a"],
  ["r4:schoolhouse:enchanted-forest:medium:01","3d3b87e025959bc23a08816c314b2c0b298d4cfa5593b0f73a78b4b54ae3ec63"],
  ["r4:schoolhouse:temperate:small:02","f5c39e7a305873510749ce158993784f12681a28fdc86af14f4163d9aa0e04d6"],
  ["r4:schoolhouse:enchanted-forest:small:02","57b4f8acabcbc75bf938956ad4741aa69b40ceeb567d74bcb9ecd131cfc7b207"],
  ["r4:schoolhouse:mountain:small:01","32eb680c96fca008160e407b51e281c336345db2f4afeeb1b3fdf73ae34cad08"],
  ["r4:schoolhouse:temperate:medium:01","49140e5d4fc4284221554aef15755008244cce25794e14fc5c993559d03f8c42"],
  ["r4:schoolhouse:snow:small:01","9a85b65e88a2a223a7bc0911fc78be351fd0eca7550a60fdbc8503ff59854233"],
  ["r4:schoolhouse:temperate:small:01","9912c18e3b7c14fb2e59ec092459c739dfd867adb99a9759149be746ea47552f"],
  ["r4:schoolhouse:temperate:large:02","1aa841765b984c0e42a9f6e3b21df124abce53a9aa56dbde9015c7f816c40874"],
  ["r4:schoolhouse:mountain:large:04","bd1ff70e82e06c93c773da935fd5256fc20b6bd3ef38739c7c745701484ddb97"],
  ['r4:schoolhouse:desert:small:01','2126edd700d8314b9322f2475ba86a46e24fd3a032b6789c7811d4f63c9ff0dd'],
  ['r4:schoolhouse:desert:small:02','c385f5341635b835bcbd98975878ebb4ef141ce91cd0085a8398b80e7f0b5f9c'],
]);
const facings = ['north', 'east', 'south', 'west'];
export const registeredSchoolFor = plot => versions.get(plot?.canonicalId) === plot?.sourceVersion &&
  versions.has(plot?.canonicalId) && Number.isInteger(plot.turns) && plot.turns >= 0 && plot.turns < 4;
export function registeredSchoolSource(plot) {
  if (!registeredSchoolFor(plot)) return null;
  const [, , biome, size] = plot.canonicalId.split(':');
  return {biome, size, settlement:authored.get(plot.canonicalId).settlement??'village', placementContractSha256:authored.get(plot.canonicalId).digest};
}
export const isRegisteredSchoolId = id => versions.has(id);
export const isRegisteredSchoolVisit = (site, visitId) => [...versions.keys()].some(id =>
  visitId===settlementLandmarkId(site,id.replaceAll(':','-')));
const sha = async value => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',
  new TextEncoder().encode(JSON.stringify(value)))), byte => byte.toString(16).padStart(2, '0')).join('');

export function inspectRegisteredSchool(world, blueprint, plot) {
  const source=registeredSchoolSource(plot);
  if (!source || blueprint?.id !== plot.canonicalId || blueprint.type !== 'schoolhouse' ||
      blueprint.biome !== source.biome || blueprint.size !== source.size) return null;
  const {overlay, placement} = originalInstitutionPlacement(blueprint, plot.sourceVersion);
  const {at,playerAt} = housePositions(overlay, { ...plot, entrances: [{facing:facings[plot.turns]}] });
  const rooms = blueprint.spaces.map(({access}) => at(access));
  const fittings = overlay.staticPlacements.filter(cell => /^pack[1-4]:/.test(cell.asset)).map(cell => {
    const {numericId, orientation, variant} = resolveHearthCell(cell);
    return {point:at(cell.at), numericId, orientation:(orientation+plot.turns)%4, variant};
  });
  if (!rooms.length || !fittings.length) return null;
  const hasOriginalFittings = mounted => rooms.every(point =>
    matchesServiceFloor(mounted, point, BLOCK.WOOD) || matchesServiceFloor(mounted, point, BLOCK.STONE)) &&
    fittings.every(({point,numericId,orientation,variant}) => {
      const actual = mounted.manual14Layer?.get(point);
      return actual?.numericId === numericId && actual.orientation === orientation && actual.variant === variant;
    });
  if (!hasOriginalFittings(world)) return null;
  const {course,doorway} = authored.get(plot.canonicalId);
  const worker=ELDERWOOD_WORKERS.find(row=>row.id==='aw:root-archivist').species;
  const query=createWorldQuery(createM7MobCollisionReader(world),{resident:()=>true,sectionAt:runtimeSectionForY});
  const grounded=point=>query.grounded(point,worker.body);
  const centers=doorway===null?course.map(playerAt):null;
  const route=centers ? centers.every((point,i)=>grounded(point)&&(!i||
    Array.from({length:15},(_,j)=>(j+1)/16).every(t=>grounded(point.map((v,k)=>centers[i-1][k]+(v-centers[i-1][k])*t))))) ? centers : null
    : fitAuthoredWorkerDoorway(world,{local:course,doorway,turns:plot.turns,at,playerAt,check:grounded});
  if(!route) return null;
  const reverse=inspectOriginalGroundedInstitutionCourse(world,blueprint,plot,'teacher-area','classroom',
    route.map((_,index)=>course[index]));
  const from=blueprint.spaces.find(room=>room.kind==='teacher-area')?.access;
  const to=blueprint.spaces.find(room=>room.kind==='classroom')?.access;
  const nav=new Set(blueprint.navigation.map(row=>row.at.join(',')));
  const key=p=>p?.map(Math.floor).join(',');
  if(doorway===null&&!reverse)return null;
  if(!reverse&&(key(from)!==key(course[0])||key(to)!==key(course.at(-1))||
      !course.every(point=>nav.has(key(point)))))return null;
  return {placement, route, hasOriginalFittings, visit:route.at(-1).map(Math.floor)};
}

function reference(scope, pin, receipt, kind) {
  if (!/^[a-f0-9]{64}$/.test(pin??'')) return null;
  const ref = villagePlacementReceiptReference(scope,pin,kind), {source,claim}=villagePlacementReceiptRoute(ref);
  return receipt?.request?.source===source && receipt.request.evidence===ref && receipt.claim===claim &&
    Number.isSafeInteger(receipt.revision) && receipt.revision>0 && (kind!=='road'||receipt.outcome===ref) ? ref : null;
}
export function readRegisteredSchoolCustody({world,scope,placement,paving,placementSha256,pavedStageSha256,roads,isCurrent}) {
  if (isCurrent?.()!==true || scope?.generator!==generator || !['village','town'].includes(settlementClassForSite(scope.site)) ||
      world?.seed!==scope.seed || world.base?.generationProfile?.generator!==generator) return [];
  const ref=reference(scope,placementSha256,placement,'placement');
  if(!ref || !reference(scope,pavedStageSha256,paving,'road') || paving.revision!==placement.revision+1) return [];
  const [seed,rx,rz]=scope.site.split(':').slice(2).map(Number), plots=readVillageCohortPlacements(ref,placement.outcome);
  if(seed!==scope.seed || !plots ||
      !roads?.some(key=>{
        const point=typeof key==='string' && /^-?\d+,-?\d+,-?\d+$/.test(key) ? key.split(',').map(Number) : null;
        return point && settlementRegionContains(rx,rz,point[0],point[2]) &&
          world.get(...point)===VILLAGE_ROAD_PAVING_ID && world.getPack2State?.(...point)?.id===VILLAGE_ROAD_PAVING_ID;
      })) return [];
  return plots.filter(plot=>{
    const source=registeredSchoolSource(plot);
    if(!source || settlementClassForSite(scope.site)!==source.settlement ||
        plots.some(row=>row.canonicalId.split(':')[2]!==source.biome) ||
        !settlementRegionContains(rx,rz,plot.origin[0],plot.origin[2]))return false;
    return source.biome==='desert'||settlementBiomeAt(plot.origin[0],plot.origin[2],seed)===source.biome;
  })
    .map(plot=>({plot,ref}));
}

export async function openRegisteredSchools(ports, receipts, {roads,catalog}={}) {
  const world=ports.getWorld(),isCurrent=()=>ports.isCurrent()&&ports.getWorld()===world;
  const {scope,placement,placementSha256}=receipts, result=[];
  for(const {plot,ref} of readRegisteredSchoolCustody({world,...receipts,roads,isCurrent})){
    const source=registeredSchoolSource(plot), entry=catalog?.get?.(plot.canonicalId);
    if(entry?.canonicalId!==plot.canonicalId || entry.sourceVersion!==plot.sourceVersion ||
        entry.category!=='schoolhouse' || entry.biome!==source.biome || entry.size!==source.size ||
        !entry.settlements?.includes(source.settlement) || !entry.placement?.orientations?.includes(plot.turns)) continue;
    const blueprint=await catalog.loadBlueprint(plot.canonicalId,{settlement:source.settlement,version:plot.sourceVersion});
    if(!isCurrent()) return [];
    const inspected=inspectRegisteredSchool(world,blueprint,plot);
    if(!inspected || await sha(inspected.placement)!==nativeContracts.get(plot.canonicalId) || await sha(entry.placement)!==authored.get(plot.canonicalId).digest || !isCurrent()) continue;
    const id=plot.canonicalId.replaceAll(':','-');
    const owner=await openStaffedSchool({...ports,indexedDB:mountainV8DatabaseFactory(ports.indexedDB),
      isCurrent,scope:{worldId:'world:'+scope.seed,profileId:scope.generator},
      readPlayer:ports.readSchoolPlayer??ports.readPlayer},{
      placement:{scope,digest:placementSha256},reference:ref,placementReceipt:placement,
      teacherId:scope.site+':'+id+':teacher',displayName:source.settlement==='town'?'Town Teacher':'Village Teacher',biome:source.biome,scopeToSite:true,
      route:inspected.route,hasOriginalFittings:inspected.hasOriginalFittings,
      visit:{id:settlementLandmarkId(scope.site,id),label:entry.title??(source.settlement==='town'?'Town School':source.biome==='desert'?'Desert Village School':'Village School'),point:inspected.visit}
    });
    if(owner&&isCurrent())result.push(owner);
  }
  return result;
}
