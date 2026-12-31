import {scout3WindowPins} from './scout3-window-pins.mjs';
import {fittedBearingRuntime as fitted} from './fitted-bearing-runtime.mjs';
import {exactCarpenterSeat} from './carpenter-seat-pins.mjs';
import {exactSourceLocalLineage} from './exact-source-local-three-lineage.mjs';
import {exactGreenhousePotion} from './exact-greenhouse-potion-lineage.mjs';
import {exactBank} from './exact-bank-lineage.mjs';
import {masonStockThreeSource} from './mason-stock-three-lineage.mjs';
import{insetMasonPilot as inset,insetDesertPilot as desertInset,insetMountainPilot as mountainInset}from'./inset-mason-pilot.mjs';
import {exactWorkshop} from './exact-workshop-lineage.mjs';
import {exactStockWorkshop} from './exact-stock-workshop-lineage.mjs';
import{miningInsetLineage}from'./mining-inset-source-lineage.mjs';
import {guildFascia} from './guild-fascia-lineage.mjs';
import {desertShopLineage} from './desert-shop-lineage.mjs';
import {arcaneRimLineage} from './arcane-rim-lineage.mjs';
import{approvedArmorerRoofSuccessor}from'./armorer-roof-successors.mjs';
import { alphaBuildingScope } from '../../assets/civilization/alpha-1515-scope.mjs';

const membership = new Map(alphaBuildingScope.originals.map(([id, version, disposition]) => [id, { version, disposition }]));

// The census and old saves retain their original versions. Only new intake
// uses the creator's exact fireplace omission (alpha-mirage-omit-fireplace).
const mirageId = 'r1:house:desert:small:005';
const priorMirage = 'c241a56b13f9a995423d39df3f484fc41c778fd68a9d87aeb46fb43dcd5807cb';
const revisedMirage = 'ae301f9a2fc7dbcf4aa3f299bb7533e9b22696be7064292c44da28569c94c784';

export function frozenAlphaBuildingDisposition(canonicalId, sourceVersion) {
  const original = membership.get(canonicalId);
  return original && original.version === sourceVersion ? original.disposition : undefined;
}

export function alphaBuildingDisposition(canonicalId, sourceVersion) {
  const scout3= scout3WindowPins.find(p=>p.id===canonicalId);if(scout3)return sourceVersion===scout3.version&&frozenAlphaBuildingDisposition(canonicalId,scout3.previous)==='alpha'?'alpha':undefined;
  if(canonicalId==="r2:magic-shop:mountain:small:02")return sourceVersion==="f2927c65c2a19fe810cc25baeed2643e78e99e034343b109b8444dc90351a910"&&frozenAlphaBuildingDisposition(canonicalId,"b96fbbc7efaed818a93b18d80a609dcb167d46ca3e6de0871e3d502f5373ea48")==="alpha"?"alpha":undefined;
  const fit=fitted.sourceProfiles.find(p=>p.canonicalId===canonicalId);if(fit)return sourceVersion===fit.sourceVersion&&frozenAlphaBuildingDisposition(canonicalId,fit.previous)==='alpha'?'alpha':undefined;
  const carpenter=exactCarpenterSeat(canonicalId);if(carpenter)return sourceVersion===carpenter.sourceVersion&&frozenAlphaBuildingDisposition(canonicalId,carpenter.previous)==='alpha'?'alpha':undefined;
  if(canonicalId==='r3:barracks:enchanted-forest:medium:1')return sourceVersion==='2b1fc6919b885432e276ec59c168dedafefa43ff8316176c46da7f97cb7c051f'&&frozenAlphaBuildingDisposition(canonicalId,'d91bf9f271baeb37dbbeaf180b3eb59b02f025a0188cc1076e294e7b17665b03')==='alpha'?'alpha':undefined;
  const masonStock=masonStockThreeSource(canonicalId);if(masonStock)return sourceVersion===masonStock.sourceVersion&&frozenAlphaBuildingDisposition(canonicalId,masonStock.previous)==='alpha'?'alpha':undefined;
  const local=exactSourceLocalLineage(canonicalId);if(local)return sourceVersion===local.next&&frozenAlphaBuildingDisposition(canonicalId,local.old)==='alpha'?'alpha':undefined;
  if(canonicalId==='r2:tailor:snow:medium:02')return sourceVersion==='2508cea7ccd6d1c4905e0b910a4a9da1d1ef5aa7db10f50b421bde8da3bd6a63'&&frozenAlphaBuildingDisposition(canonicalId,'6d641e3f97c86f82476407145577ea8234e4a76e32496ba1021b12e3fdd7bca6')==='alpha'?'alpha':undefined;
  if(canonicalId==='r1:lighthouse:snow:small:002')return sourceVersion==='42f3fbd3153d4a78d77eae116e132fefa556cad58aeb39d8f19628efc1579567'&&frozenAlphaBuildingDisposition(canonicalId,'5cd1035917a6e45048e77cf681263fe26c72e034cea5b76649221dd01aedbda0')==='alpha'?'alpha':undefined;
  const gp=exactGreenhousePotion(canonicalId);if(gp)return sourceVersion===gp.next&&frozenAlphaBuildingDisposition(canonicalId,gp.frozen)==='alpha'?'alpha':undefined;
  const bank=exactBank(canonicalId);if(bank)return sourceVersion===bank.next&&frozenAlphaBuildingDisposition(canonicalId,bank.old)==='alpha'?'alpha':undefined;
  const mining=miningInsetLineage(canonicalId);if(mining)return sourceVersion===mining.sourceVersion&&frozenAlphaBuildingDisposition(canonicalId,mining.previous)==='alpha'?'alpha':undefined;
  const stock=exactStockWorkshop(canonicalId);if(stock)return sourceVersion===stock.next&&frozenAlphaBuildingDisposition(canonicalId,stock.old)==='alpha'?'alpha':undefined;
  if(canonicalId===mountainInset.canonicalId)return sourceVersion===mountainInset.sourceVersion&&frozenAlphaBuildingDisposition(canonicalId,mountainInset.previous)==='alpha'?'alpha':undefined;
    if(canonicalId===desertInset.canonicalId)return sourceVersion===desertInset.sourceVersion&&frozenAlphaBuildingDisposition(canonicalId,desertInset.previous)==='alpha'?'alpha':undefined;
    if(canonicalId===inset.canonicalId)return sourceVersion===inset.sourceVersion&&frozenAlphaBuildingDisposition(canonicalId,inset.previous)==='alpha'?'alpha':undefined;
  const w=exactWorkshop(canonicalId);if(w)return sourceVersion===w.next&&frozenAlphaBuildingDisposition(canonicalId,w.old)==='alpha'?'alpha':undefined;
  const fascia=guildFascia(canonicalId);if(fascia)return sourceVersion===fascia.version&&frozenAlphaBuildingDisposition(canonicalId,fascia.previous)==='alpha'?'alpha':undefined;
  if(canonicalId==='r2:jeweler:desert:medium:01')return sourceVersion==='fae6ca6644d59d0a7cca510470f029b4bedafafd8da5d705b93e650dbbe0efbf'&&frozenAlphaBuildingDisposition(canonicalId,'0fb0a569ae425dda938dc53ea528a87169e251fd83ea5d442b5831c548d84d96')==='alpha'?'alpha':undefined;
  if(canonicalId==='r2:butcher:snow:small:04')return sourceVersion==='255d1d461af97fdd20286e4177c4082c5695992f6a1bb5185d068f22914c751f'&&frozenAlphaBuildingDisposition(canonicalId,'829f00ad6361a4aa48df408a55c4b4add92aedd4432e3688be32204450ed8bfb')==='alpha'?'alpha':undefined;
  if(canonicalId==='r2:jeweler:desert:small:04')return sourceVersion==='04e84f315eb4e41725976ea701e5d233334b0f013791aa0007b46060ab503e60'&&frozenAlphaBuildingDisposition(canonicalId,'96223152e4f27ab60da5a08fbc44dcf19da6c6b4b1ec2db50636d60e84bfb21e')==='alpha'?'alpha':undefined;
  if(canonicalId==='r2:bookshop:desert:large:04')return sourceVersion==='866d24ad1c204818d1e3af7133c82bdb6d172e4cdf435a2375cfdf6b25ef4332'&&frozenAlphaBuildingDisposition(canonicalId,'d818ea7bb33a4cd45be76000d73ae404c8b595a1818ab976073b366093749b93')==='alpha'?'alpha':undefined;
  if(canonicalId==='r2:butcher:snow:medium:04')return sourceVersion==='9c7e40cd7dce70248cff9e13297ec39fede09a78612ce2d88f8dc9ed2d0b442f'&&frozenAlphaBuildingDisposition(canonicalId,'f2ee475892173ba610baa3142d57e2d9e1fb4628b6ee0692405c8a76a1385898')==='alpha'?'alpha':undefined;
  const shop=desertShopLineage(canonicalId);if(shop)return sourceVersion===shop.sourceVersion&&frozenAlphaBuildingDisposition(canonicalId,shop.predecessor)==='alpha'?'alpha':undefined;
  const rim=arcaneRimLineage(canonicalId);if(rim)return sourceVersion===rim.sourceVersion&&frozenAlphaBuildingDisposition(canonicalId,rim.predecessor)==='alpha'?'alpha':undefined;
  if(canonicalId==='r2:potion-shop:mountain:small:01')return sourceVersion==='5842c87a147ba99a3da0f7440ca16af98fc44e2ca06832150dcc3890945f08e4'&&frozenAlphaBuildingDisposition(canonicalId,'1c005d13d257659e371ed2cac4168cf5c6d73c289e7f9712b3ae6343f5ecb530')==='alpha'?'alpha':undefined;
  if(canonicalId==='r2:potion-shop:mountain:medium:02')return sourceVersion==='9a9edf59b834be4d28ab0854a09709e847f46256ccf59395a536c89d745a278a'&&frozenAlphaBuildingDisposition(canonicalId,'01b91c104b1c23bc58760228cf1e5d5a8e6f52c5153a78c861695273662a6922')==='alpha'?'alpha':undefined;
  if(canonicalId==='r2:magic-shop:mountain:medium:01')return sourceVersion==='79724d2fec16a075f7ad87bd340ef67fd95707ba8e0a37dddd554769c6b0160f'&&frozenAlphaBuildingDisposition(canonicalId,'4ec5520556c277e697a7009618f8da421d821445e676c78c35f93dd61c00b994')==='alpha'?'alpha':undefined;
  if(canonicalId==='r2:potion-shop:temperate:medium:01')return sourceVersion==='66f7f2bf2c6fc80b76ba5c740fe7d629af3928a61288c9c7d04064ba2b3be723'&&frozenAlphaBuildingDisposition(canonicalId,'eaab48f76c226c53895b221464b3cdea7b39c87609f16e2cab4181a2c0db3716')==='alpha'?'alpha':undefined;
  if(canonicalId==='r2:potion-shop:snow:large:02')return sourceVersion==='4a2007590a6582e97b395e3c32b70692dd02d78e7c42794f175039f1da1e3227'&&frozenAlphaBuildingDisposition(canonicalId,'b9b03ee9ed704327063843915f30ae9cb6699101958b8f606fab2e50c0e50b92')==='alpha'?'alpha':undefined;
  if(canonicalId==='r2:potion-shop:snow:medium:01')return sourceVersion==='d75bf103145a8029c54834975174c25193c36099257a4f0c6e56ffbb5850bed2'&&frozenAlphaBuildingDisposition(canonicalId,'6529898bea86f78e628fb5952c4726056e8ed86d3589136f6638bf968ed7d2b6')==='alpha'?'alpha':undefined;
  const armorer=approvedArmorerRoofSuccessor(canonicalId);if(armorer)return sourceVersion===armorer.sourceVersion&&frozenAlphaBuildingDisposition(canonicalId,armorer.predecessor)==='alpha'?'alpha':undefined;
  if(canonicalId==='r1:lighthouse:desert:small:001') return sourceVersion==='e6a6c7352ab3ed5a0b696c709d25b415e5574449e5631e11dab664a39b2efbdc'&&frozenAlphaBuildingDisposition(canonicalId,'90e69c6c66a89d52262d7f77909ccfbfe50246f24e358d8bfff8a8c865359d99')==='alpha'?'alpha':undefined;
  if(canonicalId==='r2:bakery:mountain:medium:01')return sourceVersion==='b32d15c3e72f1932425e92e156cedef93dc4030a89facc59f1344dd3d943b381'&&frozenAlphaBuildingDisposition(canonicalId,'93772411748b90d3499fc8ea2766e25a3c01f104eb40d9be7035d4a554614065')==='alpha'?'alpha':undefined;
  if(canonicalId==='r2:bakery:enchanted-forest:medium:01')return sourceVersion==='8fbe7dcdd8ae6833ab04efd4bb107035a8a0c3a5c587a02f71770c0e173ccf17'&&frozenAlphaBuildingDisposition(canonicalId,'0e72f7a6a7b4d4f8fd9e8622508f5b01f65846974dde2c43f5e127230e1d10fe')==='alpha'?'alpha':undefined;
  // Creator-approved exact structural successors only; frozen census/predecessor stays untouched.
  if(canonicalId==='r1:farm-barn:desert:large:004')return sourceVersion==='15aaf1387ce623a95a1d1e78a12141569bc90abd5cbe7238d7e1d76bd606d7d6'&&frozenAlphaBuildingDisposition(canonicalId,'4ed822328d12859f7762e0019485a87a3842066901c7cb8167077ce1cf0cde30')==='alpha'?'alpha':undefined;
  if(canonicalId==='r2:butcher:temperate:large:04')return sourceVersion==='4779b8ff6115ddac8d4cde6f67b55e1092c60a91dd87d6007687f6965750b9b6'&&frozenAlphaBuildingDisposition(canonicalId,'56f3af589d4b998475972b38df68864004b59640bdee2149a8f7a360c5065cd4')==='alpha'?'alpha':undefined;
  if(canonicalId==='r2:butcher:enchanted-forest:large:04') return sourceVersion==='960c9b2cf9d2ecf0a30e596105d7a51dae83212c63ff0b692cc7d19f7559ad0c'&&frozenAlphaBuildingDisposition(canonicalId,'b6cfafb211ab8ddb37ff78d4e9135c66220739785a6c9daadc446a4d95471990')==='alpha'?'alpha':undefined;
  if(canonicalId==='r1:fishing-lodge:enchanted-forest:medium:001') return sourceVersion==='391854791d0bedd531979153ebff2cae4f44e2a3687a7eed650586b19674559a' && frozenAlphaBuildingDisposition(canonicalId,'86bef3f97491a24e118008dfce800268126cc74db8dc88e287f982b36fa371f3')==='alpha'?'alpha':undefined;
  if(canonicalId==='r1:fishing-lodge:mountain:medium:001') return sourceVersion==='025c51fdbe9e158c25198f82e66b3f96b2126b0d9cc227e30b282fd586e91209' && frozenAlphaBuildingDisposition(canonicalId,'7eadd7cd998f25bd0609f174f591b5d70cf3d53d80ab7c453d3adec5fb609a2d')==='alpha'?'alpha':undefined;
  if(canonicalId==='r1:lighthouse:mountain:small:001') return sourceVersion==='8f00650c46b278845b78dcc31ec3783ac91c23f877d2bb4b77170baf689347c5'&&
    frozenAlphaBuildingDisposition(canonicalId,'aeba5104326926938dbc2ba83a9122322a2b53ff8431c7ca667857f54105218c')==='alpha'?'alpha':undefined;
  if (canonicalId==='r1:lighthouse:snow:small:001') {
    return sourceVersion==='07dee143fb77f3a338beee382179d31b9d31916915dcffaf39791e97c2b2b534' &&
      frozenAlphaBuildingDisposition(canonicalId,'9b5f397fe5accd66fcbb0566da99923a1a21a1b1ae72cb91ebaa9042ea2cd587')==='alpha' ? 'alpha' : undefined;
  }
  if (canonicalId==='r1:lighthouse:enchanted-forest:medium:003') return sourceVersion==='f1cc87eb765319f36f76862610c926bed1652773293310c3dfd10d732243d317' &&
    frozenAlphaBuildingDisposition(canonicalId,'e11f8d17d6923aeccf5e0ad24839987298d5559aadb52de84aa93106df459516')==='alpha' ? 'alpha' : undefined;
  // Same frozen Alpha slot, exact reviewed Snow Forge collision repair only.
  // Census/source archives keep the predecessor; production may receive only the repaired successor.
  if (canonicalId === 'r3:blacksmith:snow:medium:1') {
    return sourceVersion === '9daad8acf4a225bfece6e3c2156ca67f750f0b1cf8e6974fa649fa48f5c7329b' &&
      frozenAlphaBuildingDisposition(canonicalId, '220e3a9cf9aec90da9840f0988a83270b1823575fe96de3966ee9aa872d2c596') === 'alpha' ?
      'alpha' : undefined;
  }
  if (canonicalId==='r3:barracks:temperate:small:1') return sourceVersion==='678c25a5478f09d3cc9aca928446dd7abfc16c994febaf94dcf2f0b17c031813' &&
    frozenAlphaBuildingDisposition(canonicalId,'019c2b825a161a4fad2230606985c357606da7547188f540089176005ea41a7d')==='alpha' ? 'alpha' : undefined;
  if (canonicalId === 'r2:temple:snow:large:01') {
    return sourceVersion === '5104d3749e45968a911e8b803e0f43b76f0eef42f0ebfb30f6657cbbf6913949' &&
      frozenAlphaBuildingDisposition(canonicalId, '174181f7d988ff97f83a8a7b60bb25f474b36eaa0a97f72dc59fc1f3b91809e0') === 'alpha' ?
      'alpha' : undefined;
  }
  if(canonicalId==='r2:temple:temperate:small:01')return sourceVersion==='e33b2a9446b1cd6ba1d9ec0420c6680ad4263292f34f85a4dfe6efcaaf4054fa'&&
    frozenAlphaBuildingDisposition(canonicalId,'c81092bacaf0e51782abb633afda0eedaf1ab2daa36862e27b544ae94d9667dd')==='alpha'?'alpha':undefined;
  if(canonicalId==='r2:temple:desert:small:01')
    return sourceVersion==='5ca9737558377becb8c85707abf2926ac3b97c8d7fb96636878d78052391cfa0'&& frozenAlphaBuildingDisposition(canonicalId,'e5dc753821e305376db4fb1cee92207b6f7d4af57f2d9f875b60886b1ac040a0')==='alpha'?'alpha':undefined;
  if (canonicalId !== mirageId) return frozenAlphaBuildingDisposition(canonicalId, sourceVersion);
  return sourceVersion === revisedMirage && frozenAlphaBuildingDisposition(mirageId, priorMirage) === 'alpha'
    ? 'alpha' : undefined;
}

export function allowsNewAlphaBuilding({ canonicalId, sourceVersion }) {
  return alphaBuildingDisposition(canonicalId, sourceVersion) === 'alpha';
}

export function requireNewAlphaBuilding(entry) {
  if (!allowsNewAlphaBuilding(entry)) throw Error('Original is outside the exact web Alpha scope: ' + entry.canonicalId);
}
