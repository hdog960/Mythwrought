import {divinity} from './covenants.mjs';
// Isolated candidate policies; host must exclusively route activity through this wrapper and atomically commit state. No live effects or inventory mutation.
const rows=[
  [
    "eternal-flame",
    [
      "forge-cost",
      "forge-quality"
    ],
    [
      "smithing",
      "forging"
    ],
    "heat-ward",
    12,
    45,
    "refined-metal",
    "forge-sacred-tool",
    [
      "Ember Pattern",
      "Tempered Ember Seal",
      "Keeper of the Kiln"
    ]
  ],
  [
    "verdant-covenant",
    [
      "animal-care-cost",
      "cultivation-yield"
    ],
    [
      "husbandry",
      "cultivation",
      "restoration"
    ],
    "sanctuary-renewal",
    15,
    60,
    "renewable-botanical",
    "restore-sanctuary",
    [
      "Grove Pattern",
      "Living Seed Talisman",
      "Rootwarden"
    ]
  ],
  [
    "veiled-order",
    [
      "stealth-noise",
      "secret-clue-range"
    ],
    [
      "stealth",
      "secret-discovery"
    ],
    "veil-step",
    18,
    75,
    "rare-inscription",
    "complete-stealth-expedition",
    [
      "Silent Script",
      "Shrouded Lens",
      "Keeper of Secrets"
    ]
  ],
  [
    "astral-communion",
    [
      "magic-cost",
      "celestial-clue-range"
    ],
    [
      "magic",
      "celestial-discovery"
    ],
    "star-focus",
    16,
    60,
    "arcane-reagent",
    "recover-arcane-artifact",
    [
      "Orbit Diagram",
      "Orbital Prism",
      "Star Archivist"
    ]
  ],
  [
    "iron-oath",
    [
      "guard-cost",
      "guard-stagger-resistance"
    ],
    [
      "defensive-combat",
      "protection"
    ],
    "oath-shield",
    20,
    75,
    "worked-alloy",
    "protect-in-danger",
    [
      "Ward Pattern",
      "Wardkeeper Emblem",
      "Unbroken Oath"
    ]
  ],
  [
    "deepward-faith",
    [
      "mining-cost",
      "underground-hazard-resistance"
    ],
    [
      "mining",
      "underground-discovery"
    ],
    "stone-ward",
    16,
    60,
    "cut-gemstone",
    "find-deep-landmark",
    [
      "Echo Pattern",
      "Echoing Geode",
      "Depth Keeper"
    ]
  ],
  [
    "tidal-circle",
    [
      "fishing-cost",
      "water-restoration-efficiency"
    ],
    [
      "fishing",
      "water-restoration"
    ],
    "tide-renewal",
    15,
    60,
    "aquatic-resource",
    "discover-rare-aquatic-life",
    [
      "Current Pattern",
      "Stillwater Shell",
      "Tide Keeper"
    ]
  ],
  [
    "wandering-light",
    [
      "travel-endurance-cost",
      "landmark-clue-range"
    ],
    [
      "region-discovery",
      "landmark-discovery"
    ],
    "far-lantern",
    12,
    45,
    "exploration-relic",
    "complete-pilgrimage",
    [
      "Lantern Pattern",
      "Pathfinder's Compass",
      "Horizon Walker"
    ]
  ]
];
function makePolicies(divinity,rows){
 const WINDOW=600,CAP=60,MAX_TARGETS=60, prefix="divinity:covenant:";
 const int=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
 const token=v=>typeof v==="string"&&/^[A-Za-z0-9:._/-]{1,128}$/.test(v);
 const need=(ok,msg)=>{if(!ok)throw Error(msg)};
 const deep=x=>{if(x&&typeof x==="object"&&!Object.isFrozen(x)){for(const v of Object.values(x))deep(v);Object.freeze(x)}return x};
 const catalog=deep(rows.map(([slug,metrics,activities,prayer,cost,cooldown,offering,trial,rewards])=>{
  const covenant=prefix+slug;
  const benefits=[[],[{metric:metrics[0],basisPoints:300}],[{metric:metrics[0],basisPoints:600},{metric:metrics[1],basisPoints:200}],[{metric:metrics[0],basisPoints:800},{metric:metrics[1],basisPoints:400}],[{metric:metrics[0],basisPoints:1000},{metric:metrics[1],basisPoints:600}]];
  return {covenant,activities,benefits,prayer:{id:"divinity:prayer:"+prayer,rank:2,costUnits:cost,cooldownSeconds:cooldown,durationSeconds:8},offering:{category:offering,rank:1,minimumQuality:2,quantity:2,devotion:12},trial:{id:"divinity:trial:"+slug,objective:trial,rank:2,repeatable:false},rewards:rewards.map((name,i)=>({id:"divinity:reward:"+slug+":"+["pattern","relic","title"][i],name,rank:[1,3,4][i],type:["recipe-unlock","item-candidate","title"][i]}))};
 }));
 const byId=new Map(catalog.map(p=>[p.covenant,p]));
 function validate(state){
  need(state?.version===1,"invalid policy state");
  const core=divinity.snapshot(state.core);
  need(int(state.lastTick,0,Number.MAX_SAFE_INTEGER)&&state.window===Math.floor(state.lastTick/WINDOW)&&Array.isArray(state.budgets)&&state.budgets.length<=8,"invalid time or budget");
  const ids=new Set();
  const budgets=state.budgets.map(b=>{
   need(b&&byId.has(b.covenant)&&core.records.some(r=>r.id===b.covenant&&r.joins>0)&&!ids.has(b.covenant)&&int(b.used,1,CAP)&&Array.isArray(b.targets)&&b.targets.length>=1&&b.targets.length<=MAX_TARGETS&&b.targets.length<=b.used&&b.targets.every(token)&&new Set(b.targets).size===b.targets.length,"invalid budget");
   ids.add(b.covenant);return {covenant:b.covenant,used:b.used,targets:[...b.targets]};
  });
  return deep({version:1,core,lastTick:state.lastTick,window:state.window,budgets});
 }
 function initial(scope){return validate({version:1,core:divinity.initial(scope),lastTick:0,window:0,budgets:[]})}
 const result=(state,changed,reason,credited=0)=>deep({state,changed,reason,credited});
 function discover(state,opaque,verify){const s=validate(state),r=divinity.discover(s.core,opaque,verify);return result(validate({...s,core:r.state}),r.changed,r.reason)}
 function switchTo(state,id,authorize){
  const s=validate(state);
  // Host must settle earlier events and commit the transition against the same revision.
  try{if(typeof authorize!=="function"||authorize(s.core,id)!==true)return result(s,false,"switch-authority-required")}catch{return result(s,false,"switch-authority-required")}
  const r=divinity.allegiance(s.core,id);return result(validate({...s,core:r.state}),r.changed,r.reason)
 }
 function earn(state,opaque,verify){
  const s=validate(state);let e;
  try{if(typeof verify==="function")e=verify(opaque,s.core.scope)}catch{}
  if(!e||e.scope!==s.core.scope||!byId.has(e.covenant)||!byId.get(e.covenant).activities.includes(e.activity)||!int(e.sequence,1,Number.MAX_SAFE_INTEGER)||!int(e.tick,0,Number.MAX_SAFE_INTEGER)||!int(e.joinEpoch,1,Number.MAX_SAFE_INTEGER)||!int(e.quality,1,3)||!token(e.target)||e.committed!==true)return result(s,false,"unverified-activity");
  if(e.sequence<=s.core.cursors.activity)return result(s,false,"replay");
  if(e.sequence!==s.core.cursors.activity+1)return result(s,false,"sequence-gap");
  if(e.tick<s.lastTick)return result(s,false,"clock-regression");
  const window=Math.floor(e.tick/WINDOW),budgets=window===s.window?s.budgets:[];
  const advance=(core,b=budgets)=>validate({version:1,core,lastTick:e.tick,window,budgets:b});
  const consume=reason=>result(advance(divinity.snapshot({...s.core,cursors:{...s.core.cursors,activity:e.sequence}})),true,reason);
  const record=s.core.records.find(r=>r.id===e.covenant);
  if(s.core.active!==e.covenant||record?.joins!==e.joinEpoch)return consume("inactive-or-old-allegiance");
  const prev=budgets.find(b=>b.covenant===e.covenant);
  if(prev?.targets.includes(e.target))return consume("repeat-target");
  const points=Math.min([0,4,10,20][e.quality],CAP-(prev?.used??0),2000-record.devotion);
  if(points<=0)return consume("budget-or-rank-cap");
  const next=divinity.earn(s.core,opaque,()=>({channel:"activity",scope:e.scope,sequence:e.sequence,covenant:e.covenant,activity:e.activity,devotion:points}));
  need(next.changed&&next.reason==="devotion","core rejected policy award");
  const b={covenant:e.covenant,used:(prev?.used??0)+points,targets:[...(prev?.targets??[]),e.target]};
  return result(advance(next.state,[...budgets.filter(x=>x.covenant!==e.covenant),b]),true,"devotion",points)
 }
 function current(state){const s=validate(state),p=byId.get(s.core.active);return {s,p,rank:p?divinity.rank(s.core.records.find(r=>r.id===p.covenant).devotion).index:-1}}
 function blessings(state){const {p,rank}=current(state);return p?p.benefits[rank]:deep([])}
 function prayerPlan(state){const {p,rank}=current(state);return p&&rank>=p.prayer.rank?deep({covenant:p.covenant,...p.prayer,requiresCanonicalAbility:true}):null}
 function offeringPlan(state){const {p,rank}=current(state);return p&&rank>=p.offering.rank?deep({covenant:p.covenant,...p.offering,requiresCanonicalInventory:true}):null}
 function trialPlan(state){const {p,rank}=current(state);return p&&rank>=p.trial.rank?deep({covenant:p.covenant,...p.trial,requiresAdventureQuest:true}):null}
 function rewards(state){const {p,rank}=current(state);return p?deep(p.rewards.filter(r=>rank>=r.rank).map(r=>({...r,covenant:p.covenant,requiresCanonicalClaim:true}))):deep([])}
 return deep({catalog,WINDOW,CAP,initial,validate,discover,switchTo,earn,blessings,prayerPlan,offeringPlan,trialPlan,rewards})
}
export const covenantPolicies=makePolicies(divinity,rows);
