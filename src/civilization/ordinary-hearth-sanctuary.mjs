import {openHearthSanctuarySelfService} from './hearth-open-passages-receiving.mjs';
import {VILLAGE_ROAD_PAVING_ID} from './village-road.mjs';
const canonicalId='r2:temple:temperate:small:01',sourceVersion='e33b2a9446b1cd6ba1d9ec0420c6680ad4263292f34f85a4dfe6efcaaf4054fa';
const approved=[
 {site:'civ:surface-v1:1518278573:1:-1',seed:1518278573,origin:[1233,8,-391],placement:'9d903f1e84f05aea31464ca6cebba1134b80144dd9fd4b6b2597a8b6383ee379',
   paved:'9d4cffd639af7f11c6baa7bd35ac64b227aa15d5db4bbe0bb799b94aefb20ad2',pavers:[-397,-398,-399,-400,-401].map(z=>[1240,6,z])},
 {site:'civ:surface-v1:2131249359:-4:4',seed:2131249359,origin:[-2767,6,3486],placement:'a95ebfc37892d2e5c125ebc254fde8038e42c4dc7f0ff8c70f078f2e82b15c60',
   paved:'00efb8ccc2e91fea5fd0e13dcf215e999e75e09cbaf035bffd6fbba512d7a59d',pavers:[3480,3479,3478,3477,3476].map(z=>[-2760,6,z])}
];
const hash=async value=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',
  new TextEncoder().encode(JSON.stringify(value))))].map(n=>n.toString(16).padStart(2,'0')).join('');
export async function openApprovedHearthSanctuary(ports,receipts,plots,catalog){
 const scope=receipts?.scope;
 const row=approved.find(r=>r.site===scope?.site&&r.seed===scope.seed&&scope.generator==='mythwrought-world-ascension-v120'&&
   r.placement===receipts.placementSha256&&r.paved===receipts.pavedStageSha256);
 const plot=plots?.[0],entry=catalog?.get(canonicalId);
 if(!row||!entry||entry.sourceVersion!==sourceVersion||!entry.settlements.includes('village')||plots.length!==1||
    plot.canonicalId!==canonicalId||plot.sourceVersion!==sourceVersion||plot.turns!==0||
    JSON.stringify(plot.origin)!==JSON.stringify(row.origin)||!ports.isCurrent())return null;
 const source=await catalog.loadBlueprint(canonicalId,{settlement:'village',version:sourceVersion});
 if(await hash(source)!==sourceVersion||!ports.isCurrent())return null;
 const world=ports.getWorld();
 const current=()=>ports.isCurrent()&&ports.getWorld()===world&&row.pavers.every(at=>world.get(...at)===VILLAGE_ROAD_PAVING_ID&&
   world.getPack2State(...at)?.id===VILLAGE_ROAD_PAVING_ID);
 if(!current())return null;
 return openHearthSanctuarySelfService({...ports,isCurrent:current},receipts,plots,{acceptedScope:scope});
}
