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
  if(canonicalId==='r2:butcher:enchanted-forest:large:04') return sourceVersion==='960c9b2cf9d2ecf0a30e596105d7a51dae83212c63ff0b692cc7d19f7559ad0c'&&frozenAlphaBuildingDisposition(canonicalId,'b6cfafb211ab8ddb37ff78d4e9135c66220739785a6c9daadc446a4d95471990')==='alpha'?'alpha':undefined;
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
