import {covenantPolicies} from './policies.mjs';
import {religionSettlement} from './settlement.mjs';
const specs=[
  [
    "Temper the Unbroken Ember",
    [
      [
        "forge-approved-sacred-tool",
        1
      ],
      [
        "verify-completed-forging",
        1
      ]
    ],
    "UNI crafting / Artifice"
  ],
  [
    "The Sanctuary Restored",
    [
      [
        "restore-approved-sanctuary",
        1
      ],
      [
        "sustain-approved-animal-care",
        3
      ]
    ],
    "World Ascension / Adventure husbandry"
  ],
  [
    "The Silent Passage",
    [
      [
        "complete-approved-stealth-route",
        1
      ],
      [
        "recover-approved-secret",
        1
      ]
    ],
    "UNI Wildlife / exploration"
  ],
  [
    "The Lost Orbit",
    [
      [
        "recover-approved-arcane-artifact",
        1
      ],
      [
        "complete-approved-celestial-study",
        1
      ]
    ],
    "UNI magic / exploration"
  ],
  [
    "Shield of the Helpless",
    [
      [
        "complete-approved-protection-encounter",
        1
      ],
      [
        "verify-protected-survivor",
        1
      ]
    ],
    "UNI combat / health"
  ],
  [
    "Echo Beneath the Stone",
    [
      [
        "discover-approved-deep-landmark",
        1
      ],
      [
        "recover-approved-mineral",
        1
      ]
    ],
    "World Ascension / UNI Gathering"
  ],
  [
    "The Stillwater Mystery",
    [
      [
        "discover-approved-rare-aquatic-target",
        1
      ],
      [
        "complete-approved-fishing",
        1
      ]
    ],
    "UNI Gathering / Liquid"
  ],
  [
    "The Lantern Road",
    [
      [
        "discover-approved-pilgrimage-site",
        3
      ],
      [
        "complete-approved-pilgrimage-route",
        1
      ]
    ],
    "World Ascension / Adventure exploration"
  ]
];
function makeTrials(policies,specs){
 const token=x=>typeof x==="string"&&/^[A-Za-z0-9:._/-]{1,128}$/.test(x);
 const proposals=Object.freeze(policies.catalog.map((p,i)=>Object.freeze({policyId:p.trial.id,covenant:p.covenant,title:specs[i][0],rank:p.trial.rank,repeatable:false,stages:Object.freeze(specs[i][1].map(([intent,target])=>Object.freeze({intent,target}))),owner:specs[i][2]})));
 function bind(policyId,mapping,verify,validateQuest){
  try{
   const p=proposals.find(p=>p.policyId===policyId);
   if(!p||!mapping||typeof verify!=="function"||verify(p,mapping)!==true||typeof validateQuest!=="function"||!token(mapping.revision)||!Array.isArray(mapping.stages)||mapping.stages.length!==p.stages.length)return null;
   const d=mapping.definition;
   if(!d||d.repeatable!==false||!Array.isArray(d.stages)||d.stages.length!==p.stages.length||validateQuest(d)!==true)return null;
   for(let i=0;i<p.stages.length;i++){
    const m=mapping.stages[i],s=d.stages[i],t=p.stages[i];
    if(m?.intent!==t.intent||!token(m.sourceRef)||!token(m.kind)||!Array.isArray(s)||s.length!==1||s[0].sourceRef!==m.sourceRef||s[0].kind!==m.kind||s[0].target!==t.target||s[0].optional!==false)return null;
   }
   return {policyId,covenant:p.covenant,questId:d.id,definitionVersion:d.version,mappingRevision:mapping.revision};
  }catch{return null}
 }
 return {proposals,bind};
}
function makeNovelty(settlement){
 const token=x=>typeof x==="string"&&/^[A-Za-z0-9:._/-]{1,128}$/.test(x);
 const keys=["worldId","profileId","generation","actorId"];
 const same=(a,b)=>a&&b&&keys.every(k=>token(a[k])&&a[k]===b[k]);
 // Pure GI2 plan with an existing canonical discovery-owner port. No alternate ledger.
 function plan(q,raw,host){
  try{
   if(q?.source!=="divinity-discovery"||typeof raw!=="string"||raw.length>65536||host.validateState(raw)!==true)return null;
   const aggregate=JSON.parse(raw),state=settlement.validate(aggregate.divinity),p=host.resolve(q,raw);
   if(!p||!same(p.scope,host.scope)||p.scope.actorId!==q.actorId||p.expectedRevision!==q.expectedRevision||!token(p.locationId)||!token(p.sourceType)||!token(p.sourceRevision)||!token(p.mappingRevision)||!token(p.claim)||p.religionScope!==state.core.scope||!Number.isSafeInteger(p.expectedDiscoveryRevision)||p.expectedDiscoveryRevision<0||host.verifyObservation(p,raw)!==true)return null;
   const before=host.readDiscovery(p,raw);
   if(before?.known!==false||before.revision!==p.expectedDiscoveryRevision||host.verifyDiscovery(p,before,raw)!==true)return null;
   const step=settlement.transition(state,{kind:"discover",scope:state.core.scope,tick:p.tick,committed:true,sequence:state.core.cursors.discovery+1,covenant:p.covenant,discoveryKind:p.discoveryKind});
   const ownerRaw=host.markDiscovery(p,raw);
   if(typeof ownerRaw!=="string"||host.validateState(ownerRaw)!==true)return null;
   const nextOwner=JSON.parse(ownerRaw),after=host.readDiscovery(p,ownerRaw);
   if(JSON.stringify(nextOwner.divinity)!==JSON.stringify(aggregate.divinity)||after?.known!==true||after.revision!==before.revision+1||host.verifyDiscovery(p,after,ownerRaw)!==true)return null;
   const next=JSON.stringify({...nextOwner,divinity:step.next});
   if(next.length>65536||host.validateState(next)!==true)return null;
   return {claim:p.claim,state:next,outcome:JSON.stringify({locationId:p.locationId,covenant:p.covenant,reason:step.reason})};
  }catch{return null}
 }
 return plan;
}
export const sacredTrials=makeTrials(covenantPolicies,specs);
export const planSacredDiscovery=makeNovelty(religionSettlement);
