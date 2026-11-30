import {MobEngine} from './continuity-engine.mjs';
import {PopulationManager} from './continuity-ecology.mjs';
import {BehaviorController} from './continuity-behavior.mjs';
import {decodeSimulationContinuity} from './continuity-envelope.mjs';

// Detached original-validator composition; never mounts a writer or grants
// authority. The caller still owns atomic durable publication and retirement.
export function restoreDetachedSimulation(world,scope,raw,privateState,options,witnesses){
  if(typeof witnesses?.envelope!=='function'||typeof witnesses?.engine!=='function'||
     typeof world?.revision!=='function'||world.revision()!==scope?.worldRevision)throw TypeError('Invalid detached scope');
  const decoded=decodeSimulationContinuity(raw,scope,witnesses.envelope);
  const engine=MobEngine.fromPrivateCheckpoint(world,privateState,witnesses.engine);
  try{
    if(JSON.stringify(engine.checkpoint())!==JSON.stringify(decoded.ecology.engine))throw TypeError('Mixed engine scope');
    // Both substates were covered by the exact external envelope witness.
    const ecoRaw=JSON.stringify(decoded.ecology),aiRaw=JSON.stringify(decoded.behavior);
    const ecology=PopulationManager.fromCheckpoint(engine,world,options,decoded.ecology,v=>v===ecoRaw);
    const behavior=BehaviorController.fromCheckpoint(engine,world,decoded.behavior,v=>v===aiRaw);
    if(world.revision()!==decoded.scope.worldRevision||
       JSON.stringify(engine.privateCheckpoint())!==JSON.stringify(privateState))throw TypeError('Detached scope changed');
    return Object.freeze({engine,ecology,behavior,scope:Object.freeze({...decoded.scope})});
  }catch(error){engine.dispose();throw error;}
}
