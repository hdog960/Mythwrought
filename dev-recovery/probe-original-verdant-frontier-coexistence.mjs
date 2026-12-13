import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { registerHooks } from 'node:module';
import { pathToFileURL } from 'node:url';

const [checkout, output] = process.argv.slice(2);
const source = pathToFileURL(`${checkout}/src/`);
const module = new URL('manual-biomes/profile-world.mjs', source);
const registry = await import(new URL('environment-ground.mjs', source));
const { FourRegionWorld, fourRegionProfile, isCombinedSeedAdmissionRefusal } = await import(module);
const marker = 'if(isSurveyedFrontierGenerator(identity.generator)){';
const candidates = [
  [39092, registry.WORLD_ASCENSION_AETHERWILDS_VERDANT_GATEWAY_GENERATOR],
  [38612, registry.WORLD_ASCENSION_AETHERWILDS_ALTERNATE_VERDANT_GATEWAY_GENERATOR],
  [-941, registry.WORLD_ASCENSION_AETHERWILDS_OUTER_VERDANT_GATEWAY_GENERATOR],
];
const variants = JSON.stringify(candidates.map(([, generator]) => generator));
const trialModule = new URL(`${module.href}?temporary-surveyed-verdant-coexistence`);
const hook = registerHooks({ load(url, context, nextLoad) {
  const result = nextLoad(url, context);
  if (url !== trialModule.href) return result;
  const code = Buffer.from(result.source).toString();
  assert.equal(code.split(marker).length,2);
  return { ...result, source: code.replace(marker,
    `if(isSurveyedFrontierGenerator(identity.generator)||${variants}.includes(identity.generator)){`) };
} });
const trial = await import(trialModule);
hook.deregister();
const hash = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const results=[];
for(const [seed,generator] of candidates){
  let frontier, original, projected;
  const row={seed,generator};
  try{
    frontier=new FourRegionWorld(seed,fourRegionProfile(seed,registry.WORLD_ASCENSION_SURVEYED_FRONTIER_GENERATOR));
    original=new FourRegionWorld(seed,fourRegionProfile(seed,generator));
  }catch(error){
    if(!isCombinedSeedAdmissionRefusal(error))throw error;
    row.originalRefused=error.message;
  }
  if(frontier&&original){
    try{
      projected=new trial.FourRegionWorld(seed,trial.fourRegionProfile(seed,generator));
    }catch(error){
      if(!trial.isCombinedSeedAdmissionRefusal(error))throw error;
      row.combinationRefused=error.message;
    }
  }
  if(projected){
    assert.ok(frontier.celestialFrontierGate&&frontier.celestialFrontierRavine&&original.aetherwildsGatewaySite);
    const upper=world=>[world.celestialFrontierGate,world.celestialFrontierRavine];
    const lower=world=>[world.aetherwildsGatewaySite,world.generatedDungeonSite,
      world.lowestUnderworldLanding,[...world.generatedUnderworldCutKeys()]];
    row.frontierExact=hash(upper(projected))===hash(upper(frontier));
    row.lowerExact=hash(lower(projected))===hash(lower(original));
    row.terrainSaveExact=hash(projected.save())===hash(original.save());
    row.gatewaySite=original.aetherwildsGatewaySite;
    const {origin:{x,y,z}}=row.gatewaySite;
    row.gatewayCells=0;
    row.changedCells=[];
    for(let dx=-9;dx<=9;dx++)for(let dy=-3;dy<=9;dy++)for(let dz=-9;dz<=9;dz++){
      const cell=[x+dx,y+dy,z+dz];
      if(projected.get(...cell)!==original.get(...cell))row.changedCells.push(cell);
      row.gatewayCells++;
    }
  }
  results.push(row);
  console.log(JSON.stringify(row));
}
await writeFile(output,JSON.stringify({scope:'Temporary native owner coexistence without save admission',results},null,2)+'\n',{flag:'wx'});
