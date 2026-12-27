import { VILLAGE_ROAD_PAVING_ID } from './village-road.mjs';
import { openPlacedSettlementTemple,inspectPlacedSettlementTemple } from './settlement-temple.mjs';
import { settlementLandmarkId } from './settlement-identity.mjs';
import { tradePlacementTransform } from './trade-materializer.mjs';
import { BLOCK } from '../voxel.mjs';
const exactRows=Object.freeze([
  {
    "scope": {
      "site": "civ:surface-v1:1775983142:-8:-1",
      "seed": 1775983142,
      "generator": "mythwrought-world-ascension-v120"
    },
    "plot": {
      "canonicalId": "r2:temple:desert:small:01",
      "sourceVersion": "5ca9737558377becb8c85707abf2926ac3b97c8d7fb96636878d78052391cfa0",
      "origin": [
        -5757,
        12,
        -430
      ],
      "turns": 0
    },
    "placementSha256": "e85368159b8526eaebc4439ac409bd5b2d599d97b123638e7bb5cba2d875a412",
    "pavedStageSha256": "d983a5a4aaf0036a84637f4b5edbd19f9c2dac312284343c4da8579d4edd01e2",
    "road": [
      [
        -5751,
        9,
        -435
      ],
      [
        -5752,
        9,
        -435
      ],
      [
        -5753,
        9,
        -435
      ],
      [
        -5754,
        9,
        -435
      ],
      [
        -5755,
        9,
        -435
      ],
      [
        -5756,
        9,
        -435
      ],
      [
        -5757,
        9,
        -435
      ],
      [
        -5758,
        9,
        -435
      ]
    ]
  },
  {
    "scope": {
      "site": "civ:surface-v1:1417612859:6:2",
      "seed": 1417612859,
      "generator": "mythwrought-world-ascension-v120"
    },
    "plot": {
      "canonicalId": "r2:temple:desert:small:01",
      "sourceVersion": "5ca9737558377becb8c85707abf2926ac3b97c8d7fb96636878d78052391cfa0",
      "origin": [
        4927,
        12,
        1951
      ],
      "turns": 0
    },
    "placementSha256": "a0bb8abcd19525a3c2861a597d5f42bb809739f5348a59bbda1b5b91bb38abdd",
    "pavedStageSha256": "25bdfbc2dab28e52113fe3bef97f52a9cf6fab4514bdf9984806d71527410157",
    "road": [
      [
        4935,
        11,
        1946
      ],
      [
        4936,
        11,
        1946
      ],
      [
        4936,
        11,
        1945
      ],
      [
        4936,
        11,
        1944
      ],
      [
        4936,
        11,
        1943
      ],
      [
        4936,
        11,
        1942
      ],
      [
        4936,
        11,
        1941
      ],
      [
        4936,
        11,
        1940
      ]
    ]
  }
]);
const digest=async x=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(x))))].map(v=>v.toString(16).padStart(2,'0')).join('');
export async function openApprovedSunveilSanctuary(ports,receipts,plots,catalog){
 const r=exactRows.find(row=>Object.keys(row.scope).every(k=>row.scope[k]===receipts?.scope?.[k])&&
   row.placementSha256===receipts.placementSha256&&row.pavedStageSha256===receipts.pavedStageSha256);
 const plot=plots?.[0],entry=catalog?.get(r?.plot.canonicalId);
 if(!r||!entry||entry.sourceVersion!==r.plot.sourceVersion||!entry.settlements?.includes('village')||
    !ports.isCurrent()||plots?.length!==1||plot.canonicalId!==r.plot.canonicalId||plot.sourceVersion!==r.plot.sourceVersion||
    plot.turns!==0||JSON.stringify(plot.origin)!==JSON.stringify(r.plot.origin))return null;
 const blueprint=await catalog.loadBlueprint(plot.canonicalId,{settlement:'village',version:plot.sourceVersion});
 if(!blueprint||await digest(blueprint)!==plot.sourceVersion||!ports.isCurrent())return null;
 const world=ports.getWorld(), at=tradePlacementTransform(blueprint,plot),altar=at([7,3,14]);
 const contract={...r.plot,extents:{x:14,z:17},altar:[7,2,13],
   floor:{asset:'pack5:081',variant:'moonwoven-glaze-sandstone-backed'},
   fitting:{point:[7,2,14],block:BLOCK.WOOD},
   landmark:{id:settlementLandmarkId(r.scope.site,'sunveil-astral-communion-altar'),label:'Sunveil Sanctuary Astral Communion Altar'},
   temple:{actorId:'player:divinity',claim:'civ:sunveil-sanctuary-inscription',covenant:'divinity:covenant:astral-communion',
     mappingRevision:'civ:sunveil-sanctuary:1',discoveryKey:'sunveil-sanctuary',hasCourt:false}};
 const current=()=>ports.isCurrent()&&ports.getWorld()===world&&r.road.length>0&&
   r.road.every(p=>world.get(...p)===VILLAGE_ROAD_PAVING_ID&&world.getPack2State(...p)?.id===VILLAGE_ROAD_PAVING_ID)&&
   world.pack5Layer?.cell(altar)?.variant==='runesworn-stone-altar'&&!!inspectPlacedSettlementTemple(world,[plot],contract);
 if(!current())return null;
 const temple=openPlacedSettlementTemple({...ports,isCurrent:current},receipts,contract);
 return temple&&{temple,observe:temple.read};
}
