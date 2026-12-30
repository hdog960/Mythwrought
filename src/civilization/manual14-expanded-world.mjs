import {sourceLocalProfile} from './combined-source-local-registry.mjs';
import { matchesModuleProducer } from './original-material-workshops.mjs';
import { openManual14ExpandedStore } from '../builder-assets/manual14-expanded-store.mjs';
import { resolveHearthCell } from './hearth-materializer.mjs';
import { openManual14ConstructionWorldStorage } from './manual14-construction-world-storage.mjs';
import { openOrdinaryDesertProduction } from './ordinary-desert-production.mjs';
import { isOriginalModuleBlueprint, mountSettlementConstruction, originalModuleStaticPlacements }
  from './settlement-materializer.mjs';
import { tradePlacementTransform } from './trade-materializer.mjs';

/** Source-bearing construction saves can reference only exact original
 * modules with a retained placement contract in the pinned catalog.
 */
export async function resolveOriginalManual14Construction(catalog, source) {
  if(sourceLocalProfile(source))return sourceLocalProfile(source).resolve(catalog,source);
  const {canonicalId,sourceVersion,turns}=source;
  const entry=catalog.get(canonicalId);
  if(entry?.canonicalId!==canonicalId||entry.sourceVersion!==sourceVersion||
     !entry.placement?.orientations.includes(turns)||source.recipeSha256!==sourceVersion)
    throw Error('Expanded Manual 1/4 original placement is unavailable');
  const blueprint=await catalog.loadBlueprint(canonicalId,{settlement:entry.settlements[0],version:sourceVersion});
  if(!blueprint||!isOriginalModuleBlueprint(blueprint)||!matchesModuleProducer(source, blueprint.id))
    throw Error('Expanded Manual 1/4 requires its exact original module');
  const {width,depth}=blueprint.envelope;
  const at=tradePlacementTransform({extents:{x:width,z:depth}},source);
  const rows=originalModuleStaticPlacements(blueprint,sourceVersion)
    .filter(({asset})=>/^pack[14]:/.test(asset)).map(cell=>{
      const shape=resolveHearthCell(cell);
      return {asset:cell.asset,numericId:shape.numericId,at:at(cell.at),orientation:(shape.orientation+turns)%4,
        ...(shape.variant!==null&&{variant:shape.variant}),...(cell.supportAt&&{supportAt:at(cell.supportAt)})};
    });
  return {recipeBytes:new TextEncoder().encode(JSON.stringify(blueprint)),rows};
}

export async function openExpandedManual14World(storage,{seed,generator,constructionFence,hasWriteAuthority}){
  let production;
  const resolveSource=async source=>{
    production??=openOrdinaryDesertProduction();
    return resolveOriginalManual14Construction((await production).catalog,source);
  };
  const store=await openManual14ExpandedStore(storage,{seed,generator,resolveSource,hasWriteAuthority});
  if(store.state!=='current'||!store.writable)
    throw Error('Expanded construction needs its exact current save before play. '+(store.reason??''));
  const worldStorage=openManual14ConstructionWorldStorage(storage,{seed,generator,constructionFence,hasWriteAuthority,
    manual14(){
      const {primary,previousGood}=store.currentImages();
      return [primary,previousGood];
    },
  });
  return Object.freeze({storage:worldStorage,store,resolveSource,
    mount(world,options){
      const session=mountSettlementConstruction(world,worldStorage,{...options,expandedManual14Store:store});
      session.validateUpperFurnishings();
      return session.manual14;
    },
  });
}
