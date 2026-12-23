import {planGeneratedTreeClearance} from '../../src/civilization/prestige-generated-trees.mjs';

// The stock hillside receiver reported this precise fill cell blocked. A
// whole-tree proof may feed a retry, never accept the fill on its own.
export function planExactForestFillRetry(world,site,fit,contacts,reservedAt){
 if(site?.biome!=='enchanted-forest'||fit?.ok!==false||fit.reason!=='protected-fill'||
    !Array.isArray(fit.at)||fit.at.length!==3||!fit.at.every(Number.isSafeInteger)||
    !Array.isArray(contacts)||contacts.some(at=>String(at)===String(fit.at)))return {ok:false,reason:'unrelated-forest-fill'};
 const proof=planGeneratedTreeClearance(world,{probes:[...contacts,fit.at],reservedAt});
 if(!proof.ok)return proof;
 return proof.cells.some(({at})=>String(at)===String(fit.at))?proof:{ok:false,reason:'fill-cell-not-a-proven-tree'};
}
