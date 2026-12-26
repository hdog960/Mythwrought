import fs from 'node:fs';
import {openVillagePlacementStage,villagePlacementStageScope} from '../moon/src/civilization/placement-stage.mjs';
import {storageForVillageImage} from '../moon/tools/civilization/village-plot-replay.mjs';
import {openM2World,planM2WorldChoice} from '../moon/src/manual-biomes/m2-runtime-bridge.mjs';
import {mountSettlementConstruction} from '../moon/src/civilization/settlement-materializer.mjs';
export function open(path){
const {placement}=JSON.parse(fs.readFileSync(path)),scope=villagePlacementStageScope(placement),{stage}=openVillagePlacementStage(placement,scope),{seed}=scope;
const storage=storageForVillageImage(seed,stage.before),{world,source}=openM2World(storage,planM2WorldChoice(String(seed)));
mountSettlementConstruction(world,storage,{allowCompactPack1:true,includePack3:true});return {world,base:world.base,seed,storage,stage,source};
}
