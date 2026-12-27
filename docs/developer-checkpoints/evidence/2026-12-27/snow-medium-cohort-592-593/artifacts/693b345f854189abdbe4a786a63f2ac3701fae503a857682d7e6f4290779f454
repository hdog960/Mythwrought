// Age of Divinity isolated covenant domain. Not mounted in game runtime.
const foundingLore = [
  [
    "eternal-flame",
    "The Eternal Flame",
    "A forge that never cooled became a refuge after the first winter of ash. Its keepers teach that destruction is justified only when something worth preserving is remade.",
    "Temper a tool before undertaking a new duty; repair before replacing.",
    "Three rising sparks",
    "#e86a32",
    [
      "smithing",
      "forging"
    ],
    "Forge sanctuaries and volcanic ruins",
    "Efficiency in forging",
    "Emberguard",
    "Tempered Ember Seal"
  ],
  [
    "verdant-covenant",
    "The Verdant Covenant",
    "The first root-wardens recorded the return of life to a barren valley. Every living thing is a borrower of the earth, not its owner.",
    "Plant a seed after a harvest; care for creatures without taking more than needed.",
    "Leaf within a ring",
    "#52be74",
    [
      "husbandry",
      "cultivation",
      "restoration"
    ],
    "Sacred groves and living gardens",
    "Creature affinity and renewal",
    "Rootward",
    "Living Seed Talisman"
  ],
  [
    "veiled-order",
    "The Veiled Order",
    "Silent archivists carried dangerous truths through a kingdom of shattered mirrors. They protect knowledge until its discovery can do more good than harm.",
    "Keep a voluntary silent vigil; record discoveries without exposing the vulnerable.",
    "Broken crescent behind a veil",
    "#9571ca",
    [
      "stealth",
      "secret-discovery"
    ],
    "Hidden libraries and secluded ruins",
    "Conditional concealment",
    "Veilstep",
    "Shrouded Lens"
  ],
  [
    "astral-communion",
    "The Astral Communion",
    "Observers traced three lunar paths and found that the heavens never repeat a moment exactly. Understanding, not obedience, is their sacred act.",
    "Record celestial observations and teach a newly discovered principle.",
    "Three orbiting stars",
    "#72b9fa",
    [
      "magic",
      "celestial-discovery"
    ],
    "Observatories and ancient arcane ruins",
    "Mystical efficiency",
    "Starlit Focus",
    "Orbital Prism"
  ],
  [
    "iron-oath",
    "The Iron Oath",
    "Travelers once defended a broken bridge together without a ruler. Their descendants judge strength by whom it shelters.",
    "Renew an oath through a protective deed, never through conquest alone.",
    "Shield crossed by an upright bar",
    "#b7c5d5",
    [
      "defensive-combat",
      "protection"
    ],
    "Mountain refuges and guard sanctuaries",
    "Conditional defense and endurance",
    "Oathshield",
    "Wardkeeper Emblem"
  ],
  [
    "deepward-faith",
    "The Deepward Faith",
    "Miners who heard stone resonate beneath the oldest galleries mapped safe paths for those who followed. The deep is an archive to be read with patience.",
    "Leave a marker for the next traveler; honor the unbroken foundation.",
    "Diamond within descending arches",
    "#d6a054",
    [
      "mining",
      "underground-discovery"
    ],
    "Deep sanctuaries and mineral chambers",
    "Underground hazard protection",
    "Stoneward",
    "Echoing Geode"
  ],
  [
    "tidal-circle",
    "The Tidal Circle",
    "After a great flood, river navigators rebuilt by learning the rhythms of changing waters. They regard adaptation as a form of courage.",
    "Return a portion of the catch to the waters; clean a vessel before sharing it.",
    "Two curling waves",
    "#35c9cd",
    [
      "fishing",
      "water-restoration"
    ],
    "Waterside sanctuaries and flooded ruins",
    "Aquatic efficiency and restoration",
    "Tide's Renewal",
    "Stillwater Shell"
  ],
  [
    "wandering-light",
    "The Wandering Light",
    "Lantern bearers connected isolated refuges by leaving trails of light. Their faith holds that unexplored places are invitations rather than possessions.",
    "Light a marker for fellow travelers and share the record of a new path.",
    "Lantern with four rays",
    "#efcf58",
    [
      "region-discovery",
      "landmark-discovery"
    ],
    "Waystones and pilgrimage destinations",
    "Exploration assistance",
    "Far Lantern",
    "Pathfinder's Compass"
  ]
];
function makeDivinity(rows){
  const ranks=Object.freeze(["Initiate","Devotee","Disciple","Champion","Exalted"]);
  const thresholds=Object.freeze([0,100,350,900,2000]);
  const religions=Object.freeze(rows.map(([slug,name,lore,tradition,symbol,color,activities,sites,blessing,prayer,reward])=>Object.freeze({id:"divinity:covenant:"+slug,name,lore,tradition,symbol,color,activities:Object.freeze([...activities]),sites,blessing,prayer,reward})));
  const byId=new Map(religions.map(r=>[r.id,r]));
  const kinds=Object.freeze(["shrine","ruin","inscription","artifact","landmark","dungeon","exploration"]);
  const sources=Object.freeze(["discovery","activity"]);
  const max=2000;
  const validScope=x=>typeof x==="string"&&x.length>0&&x.length<=128&&/^[a-zA-Z0-9:_-]+$/.test(x);
  const integer=(x,min,max)=>Number.isSafeInteger(x)&&x>=min&&x<=max;
  function snapshot(s){
    if(!s||s.version!==1||!validScope(s.scope)||!Array.isArray(s.records)||s.records.length>religions.length||!s.cursors||!sources.every(k=>integer(s.cursors[k],0,Number.MAX_SAFE_INTEGER))||Object.keys(s.cursors).length!==2)throw Error("Invalid covenant snapshot");
    const seen=new Set();
    const records=s.records.map(r=>{
      if(!r||!byId.has(r.id)||seen.has(r.id)||!integer(r.devotion,0,max)||!integer(r.joins,0,Number.MAX_SAFE_INTEGER)||(r.joins===0&&r.devotion!==0))throw Error("Invalid covenant record");
      seen.add(r.id);return Object.freeze({id:r.id,devotion:r.devotion,joins:r.joins});
    });
    if(s.active!==null&&(!seen.has(s.active)||records.find(r=>r.id===s.active).joins===0))throw Error("Invalid allegiance");
    return Object.freeze({version:1,scope:s.scope,active:s.active,records:Object.freeze(records),cursors:Object.freeze({discovery:s.cursors.discovery,activity:s.cursors.activity})});
  }
  function initial(scope){return snapshot({version:1,scope,active:null,records:[],cursors:{discovery:0,activity:0}});}
  function rank(devotion){if(!integer(devotion,0,max))throw Error("Invalid devotion");let index=0;for(let i=1;i<thresholds.length;i++)if(devotion>=thresholds[i])index=i;return Object.freeze({index,name:ranks[index],next:thresholds[index+1]??null});}
  function result(state,changed,reason){return Object.freeze({state,changed,reason});}
  function allegiance(state,id){
    const s=snapshot(state);if(id!==null&&!byId.has(id))return result(s,false,"unknown-covenant");
    if(s.active===id)return result(s,false,"unchanged");
    const rec=s.records.find(r=>r.id===id);if(id!==null&&!rec)return result(s,false,"undiscovered");
    if(rec&&rec.joins===Number.MAX_SAFE_INTEGER)return result(s,false,"history-limit");
    return result(snapshot({...s,active:id,records:s.records.map(r=>r.id===id?{...r,joins:r.joins+1}:r)}),true,"allegiance");
  }
  // Only injected, owner-controlled validation may resolve opaque receipts.
  // Each channel requires an ordered, durable, world/player-scoped sequence.
  // No local receipt issuer, localStorage writer or inventory mutation exists.
  function admit(state,opaque,verify,channel){
    const s=snapshot(state);
    if(typeof verify!=="function")return result(s,false,"authority-required");
    let r;try{r=verify(opaque,channel,s.scope);}catch{return result(s,false,"receipt-rejected");}
    if(!r||r.channel!==channel||r.scope!==s.scope||!integer(r.sequence,1,Number.MAX_SAFE_INTEGER)||!byId.has(r.covenant))return result(s,false,"receipt-rejected");
    if(r.sequence<=s.cursors[channel])return result(s,false,"replayed");
    if(r.sequence!==s.cursors[channel]+1)return result(s,false,"sequence-gap");
    const advance=patch=>snapshot({...s,...patch,cursors:{...s.cursors,[channel]:r.sequence}});
    if(channel==="discovery"){
      if(!kinds.includes(r.kind))return result(s,false,"ineligible-discovery");
      if(s.records.some(x=>x.id===r.covenant))return result(advance({}),true,"already-discovered-receipt-consumed");
      return result(advance({records:[...s.records,{id:r.covenant,devotion:0,joins:0}]}),true,"discovered");
    }
    const religion=byId.get(r.covenant);
    if(!religion.activities.includes(r.activity)||!integer(r.devotion,1,25))return result(s,false,"ineligible-activity");
    // Canonical receipt delivery records allegiance at event time. The owner must
    // settle pending receipts before changing allegiance; inactive events are
    // consumed without credit, preventing retroactive farming after switching.
    if(s.active!==r.covenant)return result(advance({}),true,"inactive-receipt-consumed");
    const current=s.records.find(x=>x.id===r.covenant);
    if(current.devotion===max)return result(advance({}),true,"maximum-receipt-consumed");
    return result(advance({records:s.records.map(x=>x.id===r.covenant?{...x,devotion:Math.min(max,x.devotion+r.devotion)}:x)}),true,"devotion");
  }
  return Object.freeze({religions,ranks,thresholds,kinds,initial,snapshot,rank,allegiance,discover:(s,o,v)=>admit(s,o,v,"discovery"),earn:(s,o,v)=>admit(s,o,v,"activity")});
}
export const divinity = makeDivinity(foundingLore);
