// Reopen one staged settlement bank as a cold start does. A construction fence means its Manual 1/4 rows live in the larger page store.
import assert from 'node:assert/strict';
import {openManual14ExpandedStore} from '../../src/builder-assets/manual14-expanded-store.mjs';
import {openManual14ConstructionWorldStorage} from '../../src/civilization/manual14-construction-world-storage.mjs';
import {draftVillagePlacementStorage} from '../../src/civilization/placement-save-repair.mjs';
import {mountSettlementConstruction} from '../../src/civilization/settlement-materializer.mjs';
import {openM2World,planM2WorldChoice} from '../../src/manual-biomes/m2-runtime-bridge.mjs';

export async function openStagedShopWorld(staged,{seed,generator}){
  const draft=draftVillagePlacementStorage(seed,staged);
  let port=draft,expandedManual14Store;
  if(staged.constructionFence){
    // A shop's rows are saved in full. A page that needs a module source is not a shop's.
    expandedManual14Store=await openManual14ExpandedStore(draft,{seed,generator,hasWriteAuthority:()=>false,
      resolveSource(){throw Error('A shop page cannot name a module source');}});
    assert.equal(expandedManual14Store.state,'current','Larger construction store refused');
    port=openManual14ConstructionWorldStorage(draft,{seed,generator,constructionFence:staged.constructionFence[0],manual14:staged.manual14});
  }
  const {world,source}=openM2World(port,planM2WorldChoice(String(seed)));
  assert.equal(source,'primary');
  mountSettlementConstruction(world,port,{allowCompactPack1:true,includePack3:true,expandedManual14Store});
  return world;
}
