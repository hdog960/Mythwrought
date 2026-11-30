import {ancientCatalog} from './catalog.mjs';
import {statueAssets} from './statue-assets.mjs';
import {effectiveFirstShrines} from './shrine-support-successors.mjs';
import {secondShrines} from './shrine-blueprints-02.mjs';
import {thirdShrines} from './shrine-blueprints-03.mjs';
import {fourthShrines} from './shrine-blueprints-04.mjs';
import {fifthShrines} from './shrine-blueprints-05.mjs';
import {createPackedStatues} from './statue-packed.mjs';
// Source-only joined catalog. No global registration or natural placement.
export function buildCompleteCatalog(defs,assets,plans,packed){
 const by=(arr,key)=>{const m=new Map();for(const a of arr){if(m.has(a[key]))throw Error("duplicate "+key);m.set(a[key],a)}return m};
 if([defs,assets.entries,plans,packed.entries].some(a=>a.length!==20))throw Error("incomplete ancient catalog");
 const planBy=by(plans,"shrineId"),assetBy=by(assets.entries,"statueId"),packBy=by(packed.entries,"statueId");by(defs,"slug");by(defs,"shrineId");by(defs,"statueId");by(defs,"blessingId");
 const rows=defs.map(d=>{const plan=planBy.get(d.shrineId),asset=assetBy.get(d.statueId),pack=packBy.get(d.statueId);if(!plan||!asset||!pack||plan.slug!==d.slug||plan.statueId!==d.statueId||plan.statuePlacement!=="reserved-unmounted"||pack.codes.length!==asset.exposedFaces.length||d.craftable!==false||d.inventoryAcquisition!==false||d.relocatable!==false||d.drops.length)throw Error("invalid ancient join "+d.slug);
 const key=p=>p.join(","),cells=new Set(plan.cells.map(c=>key(c.slice(0,3))));if(cells.size!==plan.cells.length||cells.has(key(plan.statue))||!cells.has(key([plan.statue[0],plan.statue[1]-1,plan.statue[2]])))throw Error("statue reservation "+d.slug);
 return Object.freeze({definition:d,plan,asset,packedEntry:pack})});
 return Object.freeze(rows)
}
export const effectiveShrines=Object.freeze([...effectiveFirstShrines,...secondShrines,...thirdShrines,...fourthShrines,...fifthShrines]);
export const createCompleteCatalog=()=>buildCompleteCatalog(ancientCatalog,statueAssets,effectiveShrines,createPackedStatues());
