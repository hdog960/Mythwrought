// Production candidate constructor fixes the accounting implementation to the inherited real allocator.
import {createCanonicalResonanceNetworkRoute} from './canonical-resonance-network.mjs';
import {composeCommittedAncientsEnergy} from './ancients-committed-energy-guard.mjs';
export function composeCanonicalAncientsEnergyPorts({ports,ancients,network,verifyPhysicalDelivery,verifyCreatorPolicy}={}){
 if(!network||JSON.stringify(network.scope)!==JSON.stringify(ports?.base?.scope)||network.actorId!==ancients?.actorId)throw Error('Inconsistent network scope');
 return composeCommittedAncientsEnergy({ports,ancients,networkRoute:createCanonicalResonanceNetworkRoute(network),circuitId:network.circuitId,generatorId:network.descriptor.id,verifyPhysicalDelivery,verifyCreatorPolicy});
}
