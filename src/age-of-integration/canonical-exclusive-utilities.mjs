// AU2/AU4/AU7: fixed candidate entry point; requires the existing exclusive writer
// and actual owner-supplied base state, observations and policy. No legacy fallback.
import {openExclusiveGameplayWorld} from './exclusive-gameplay-world.mjs';
import {composeCanonicalAncientsEnergyPorts} from './canonical-ancients-energy.mjs';
import {createCanonicalPreparedWaterRoute} from './canonical-prepared-water-route.mjs';
import {createCanonicalResonanceFuelRoute} from './canonical-resonance-fuel.mjs';
import {fenceCanonicalUtilityPorts} from './canonical-utility-field-fence.mjs';
export function openCanonicalExclusiveUtilities({locks,indexedDB,ports,ancients,network,water,standaloneFuel=[],verifyPhysicalDelivery,verifyCreatorPolicy}={}){
 const sameScope=x=>['worldId','profileId','generation'].every(k=>x?.scope?.[k]===ports?.base?.scope?.[k])&&x?.actorId===ancients?.actorId;
 if(!ports?.base?.scope||!Array.isArray(ports.routes)||!sameScope(water)||!sameScope(network)||!Array.isArray(standaloneFuel)||standaloneFuel.length>128||!standaloneFuel.every(sameScope))throw Error('Foreign utility scope');
 const standaloneIds=standaloneFuel.map(x=>x.descriptor?.id);
 const waterRoute=createCanonicalPreparedWaterRoute(water),fuels=standaloneFuel.map(createCanonicalResonanceFuelRoute);
 const composed=composeCanonicalAncientsEnergyPorts({ports:{...ports,routes:[...ports.routes,waterRoute,...fuels]},ancients,network,verifyPhysicalDelivery,verifyCreatorPolicy});
 return openExclusiveGameplayWorld({locks,indexedDB,ports:fenceCanonicalUtilityPorts({ports:composed,waterSource:waterRoute.source,circuitId:network.circuitId,generatorId:network.descriptor.id,standaloneIds})});
}
