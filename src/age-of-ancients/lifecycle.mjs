// AS4 independent pure shrine lifecycle; no save key, network, world writes or blessing persistence policy.
export function shrineIdentity(worldKey,shrineSlug,cell){
 if(typeof worldKey!=="string"||!/^[A-Za-z0-9_-]{1,80}$/.test(worldKey)||typeof shrineSlug!=="string"||!/^[a-z]{1,24}$/.test(shrineSlug)||!Array.isArray(cell)||cell.length!==3||!cell.every(Number.isSafeInteger)||cell[1]<-210||cell[1]>256)throw TypeError("invalid shrine identity");
 return `ancients:instance:${worldKey}:${shrineSlug}:${cell.join(",")}`;
}
export function initialRecord(identity){
 return Object.freeze({identity,revision:0,discovered:false,connected:false,powered:false,destroyed:false});
}
export function shrineStatus(r){return r.destroyed?"permanently-destroyed":!r.discovered?"undiscovered":!r.connected?"discovered-dormant":!r.powered?"connected-unpowered":"awakened";}
export function transition(r,command){
 // This isolated reducer deliberately accepts only owner-validated evidence projected into a command.
 // The caller must authenticate the authority and persist the result atomically; this is not an authority.
 const reject=reason=>Object.freeze({ok:false,reason,record:r});
 if(!r||!command||command.identity!==r.identity||command.expectedRevision!==r.revision)return reject("stale-or-wrong-instance");
 if(!Number.isSafeInteger(r.revision)||r.revision<0||r.revision>=Number.MAX_SAFE_INTEGER)return reject("invalid-revision");
 if(r.destroyed)return reject("permanently-destroyed");
 let next;
 switch(command.kind){
  case "discover":if(command.naturalObservation!==true||command.physicalVisit!==true||r.discovered)return reject("ineligible-discovery");next={discovered:true};break;
  case "observe-connection":if(!r.discovered||command.ownerValidated!==true||typeof command.connected!=="boolean"||typeof command.powered!=="boolean"||(!command.connected&&command.powered))return reject("ineligible-connection");if(command.connected===r.connected&&command.powered===r.powered)return reject("unchanged");next={connected:command.connected,powered:command.powered};break;
  case "destroy":if(command.ownerValidated!==true||command.naturalStatueDestroyed!==true)return reject("ineligible-destruction");next={destroyed:true,connected:false,powered:false};break;
  default:return reject("unknown-command");
 }
 return Object.freeze({ok:true,record:Object.freeze({...r,...next,revision:r.revision+1})});
}
