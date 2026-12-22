import {inspectCombinedVillagePlacement} from './service-placement.mjs';
import {readVillageCohortPlacements} from './placement-stage.mjs';
import {createLighthouseSignal} from './lighthouse-signal.mjs';
export const proposal=Object.freeze({
 canonicalId:'r1:lighthouse:snow:small:001',
 sourceVersion:'07dee143fb77f3a338beee382179d31b9d31916915dcffaf39791e97c2b2b534',
 stand:Object.freeze([6,20,6]),lens:Object.freeze([6,25,8])
});
// The proposed table cannot grant a role. registryRole must come from the
// authenticated catalog role receipt for this exact version, not from art.
export function bindApprovedLighthousePlot(scope,plot,registryRole,spec){
 if(!scope||!plot||!spec||registryRole?.role!=='lighthouse-signal'||
    plot.canonicalId!==spec.canonicalId||plot.sourceVersion!==spec.sourceVersion||
    registryRole.canonicalId!==plot.canonicalId||registryRole.sourceVersion!==plot.sourceVersion||
    !Array.isArray(plot.origin)||plot.origin.length!==3||!plot.origin.every(Number.isSafeInteger)||
    plot.turns!==0) return null;
 const at=p=>p.map((n,i)=>n+plot.origin[i]);
 return Object.freeze({site:scope.site,seed:scope.seed,entry:plot.canonicalId,source:plot.sourceVersion,
   turns:plot.turns,stand:Object.freeze(at(spec.stand)),lens:Object.freeze(at(spec.lens))});
}
export async function openOrdinaryLighthouseSignal({world,location,indexedDB,readApprovedRole,isCurrent}){
 const {scope,placementSha256,pavedStageSha256}=location??{};
 if(!scope||scope.seed!==world?.seed||scope.generator!==world?.base?.generationProfile?.generator||
    typeof readApprovedRole!=='function'||typeof isCurrent!=='function'||isCurrent(scope)!==true) return null;
 const sealed=await inspectCombinedVillagePlacement({indexedDB,identity:scope,isCurrent,includePaving:true});
 if(!sealed.paving||sealed.placementSha256!==placementSha256||sealed.pavedStageSha256!==pavedStageSha256||
    isCurrent(scope)!==true)return null;
 const plots=readVillageCohortPlacements(sealed.receipt.request.evidence,sealed.receipt.outcome);
 const matches=plots?.filter(p=>p.canonicalId===proposal.canonicalId&&p.sourceVersion===proposal.sourceVersion)??[];
 if(matches.length!==1)return null;
 const [plot]=matches,role=await readApprovedRole(plot);
 const mount=bindApprovedLighthousePlot(scope,plot,role,proposal);
 if(!mount||isCurrent(scope)!==true)return null;
 return createLighthouseSignal({world,verifiedMount:mount,isCurrent:()=>isCurrent(scope)===true});
}
