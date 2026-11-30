// Original AS1 source candidates. Each microvoxel key encodes x+16*y+256*z; later inlays overwrite prior microcells. Not host-mounted.
const rows=[
  [
    "warrior",
    "martial",
    "stone:6,2,6,10,11,10 bronze:5,11,5,11,15,11 bronze:3,5,6,6,10,9 steel:11,3,7,13,15,9 steel:10,8,5,14,9,11",
    {
      "physicalDamage": 0.1
    }
  ],
  [
    "guardian",
    "martial",
    "stone:6,2,6,10,12,10 bronze:5,12,5,11,15,11 steel:2,4,3,7,11,5 gold:3,5,2,6,10,3 stone:10,5,7,13,10,10 bronze:5,7,4,7,9,7",
    {
      "incomingDamage": -0.1
    }
  ],
  [
    "vital",
    "natural",
    "wood:7,2,7,9,12,9 jade:4,7,6,7,10,10 jade:9,9,5,13,12,9 jade:5,11,5,11,14,11 gold:7,14,7,9,16,9",
    {
      "maxHealth": 0.15
    }
  ],
  [
    "gambler",
    "forbidden",
    "obsidian:6,2,6,10,5,10 gold:3,5,3,8,10,8 obsidian:8,8,8,13,13,13 ivory:4,6,2,5,7,3 ivory:10,10,7,11,11,8 bronze:7,8,7,9,10,9",
    {
      "eligibleRarityWeight": 0.1,
      "incomingDamage": 0.2
    }
  ],
  [
    "scholar",
    "arcane",
    "stone:6,2,6,10,7,10 ivory:3,7,5,8,9,11 ivory:8,8,5,13,10,11 gold:7,10,7,9,14,9 bronze:5,14,5,11,15,11",
    {
      "eligibleSkillXP": 0.05
    }
  ],
  [
    "wanderer",
    "pilgrimage",
    "stone:6,2,6,8,7,9 stone:9,2,8,11,7,11 bronze:6,7,6,11,11,11 stone:7,11,7,11,14,11 wood:3,2,4,5,15,6 jade:5,8,10,11,11,13",
    {
      "movementSpeed": 0.1
    }
  ],
  [
    "arcanist",
    "arcane",
    "obsidian:6,2,6,10,9,10 amethyst:5,9,5,11,12,11 gold:7,12,7,9,15,9 amethyst:2,5,7,5,7,9 amethyst:11,5,7,14,7,9 amethyst:7,7,2,9,9,5 gold:4,5,7,7,7,9 gold:9,5,7,12,7,9 gold:7,7,4,9,9,7",
    {
      "magicalDamage": 0.1
    }
  ],
  [
    "mystic",
    "arcane",
    "stone:7,2,7,9,6,9 bronze:4,6,7,12,8,9 bronze:3,8,7,5,13,9 bronze:11,8,7,13,13,9 bronze:5,12,7,11,14,9 amethyst:7,9,7,9,11,9 gold:7,7,7,9,10,9",
    {
      "manaConsumption": -0.1
    }
  ],
  [
    "hunter",
    "martial",
    "stone:6,2,6,10,11,10 bronze:6,11,6,10,14,10 wood:2,5,4,4,12,6 wood:4,4,4,6,6,6 wood:4,11,4,6,13,6 steel:10,8,7,14,10,9 wood:3,7,4,7,9,7",
    {
      "rangedDamage": 0.1
    }
  ],
  [
    "assassin",
    "forbidden",
    "obsidian:6,2,6,10,10,10 obsidian:5,10,5,11,13,11 obsidian:6,13,6,10,15,10 steel:3,4,5,5,8,7 steel:11,7,9,13,11,11 amethyst:6,11,4,10,12,5 obsidian:4,6,6,7,8,8",
    {
      "criticalChancePoints": 0.08
    }
  ],
  [
    "harvester",
    "natural",
    "wood:7,2,7,9,14,9 jade:3,6,6,7,8,10 jade:9,8,6,13,10,10 gold:4,11,6,7,13,10 gold:9,12,6,12,14,10 gold:7,14,7,9,16,9",
    {
      "extraGatherChance": 0.1
    }
  ],
  [
    "prospector",
    "prosperity",
    "stone:4,2,5,12,6,11 amethyst:5,6,6,9,12,10 gold:9,6,7,12,10,10 bronze:3,6,5,5,9,8 amethyst:6,12,7,8,15,9",
    {
      "extraOreChance": 0.1
    }
  ],
  [
    "artificer",
    "arcane",
    "bronze:6,2,6,10,6,10 steel:3,6,7,13,10,9 steel:7,6,3,9,10,13 gold:6,10,6,10,14,10 amethyst:7,14,7,9,16,9 bronze:2,7,6,4,9,10 bronze:12,7,6,14,9,10",
    {
      "personalResonanceConsumption": -0.1
    }
  ],
  [
    "enduring",
    "pilgrimage",
    "stone:5,2,5,11,5,11 stone:6,5,6,10,12,10 bronze:5,12,5,11,14,11 wood:3,2,4,5,12,6 wood:11,2,10,13,12,12 stone:4,14,4,12,15,12",
    {
      "staminaConsumption": -0.15
    }
  ],
  [
    "shadow",
    "forbidden",
    "obsidian:5,2,5,11,4,11 obsidian:6,4,6,10,8,10 obsidian:4,8,4,12,11,12 obsidian:5,11,5,11,14,11 amethyst:7,14,7,9,16,9 amethyst:6,10,3,10,11,4",
    {
      "detectionRange": -0.15
    }
  ],
  [
    "phoenix",
    "natural",
    "bronze:7,2,7,9,10,9 gold:6,10,6,10,12,10 gold:8,12,6,10,15,8 copper:3,7,7,7,9,9 gold:1,9,7,4,12,9 copper:9,7,7,13,9,9 gold:12,9,7,15,12,9 copper:6,4,9,10,6,13",
    {
      "outOfCombatRegen": null
    }
  ],
  [
    "oceanborn",
    "natural",
    "stone:6,2,6,10,5,10 jade:6,5,6,9,9,10 jade:8,9,6,12,12,10 ivory:10,12,6,14,14,10 bronze:3,6,6,5,14,8 gold:2,13,5,6,15,9 bronze:4,7,7,7,9,8",
    {
      "underwaterDuration": 0.5
    }
  ],
  [
    "bloodbound",
    "forbidden",
    "obsidian:6,2,6,10,6,10 bronze:4,6,4,12,8,12 obsidian:4,8,4,6,12,12 obsidian:10,8,4,12,12,12 obsidian:6,8,4,10,12,6 obsidian:6,8,10,10,12,12 ruby:6,8,6,10,10,10",
    {
      "damageLeech": 0.03,
      "otherHealing": -0.2
    }
  ],
  [
    "berserker",
    "martial",
    "stone:5,2,6,11,10,10 bronze:6,10,6,10,14,10 steel:2,6,5,5,10,8 steel:11,6,8,14,10,11 steel:1,9,4,4,14,9 steel:12,9,7,15,14,12",
    {
      "lowHealthDamage": 0.2,
      "healthFractionBelow": 0.3
    }
  ],
  [
    "fortune",
    "prosperity",
    "stone:4,2,4,12,5,12 bronze:3,5,3,13,8,13 gold:4,8,4,12,10,12 gold:5,10,5,11,12,11 gold:6,12,6,10,14,10 ivory:7,14,7,9,16,9",
    {
      "extraCurrencyChance": 0.1
    }
  ]
];
export const palette={
  "stone": [
    "#777877",
    "#a4a69e"
  ],
  "bronze": [
    "#8d633b",
    "#d1a364"
  ],
  "steel": [
    "#687d8a",
    "#b9ccd5"
  ],
  "gold": [
    "#a87c29",
    "#ffda77"
  ],
  "jade": [
    "#276d52",
    "#78d3a0"
  ],
  "wood": [
    "#715036",
    "#b08b5b"
  ],
  "obsidian": [
    "#30283d",
    "#59486f"
  ],
  "ivory": [
    "#b7ad93",
    "#eee4ca"
  ],
  "amethyst": [
    "#684298",
    "#c591f4"
  ],
  "copper": [
    "#994d31",
    "#e78958"
  ],
  "ruby": [
    "#781e39",
    "#f25678"
  ]
};
function sculpt(spec,palette){const map=new Map();for(const part of ("stone:2,0,2,14,2,14 "+spec).split(" ")){const [mat,raw]=part.split(":");const b=raw.split(",").map(Number);if(!Object.hasOwn(palette,mat)||b.length!==6||!b.every(Number.isInteger)||![0,1,2].every(i=>b[i]>=0&&b[i]<b[i+3]&&b[i+3]<=16))throw Error("invalid sculpt");for(let x=b[0];x<b[3];x++)for(let y=b[1];y<b[4];y++)for(let z=b[2];z<b[5];z++)map.set(x+16*y+256*z,mat)}return Object.freeze([...map].sort((a,b)=>a[0]-b[0]).map(Object.freeze))}
function makeCatalog(rows,palette){return Object.freeze(rows.map(([slug,family,spec,effects])=>Object.freeze({slug,family,shrineId:"ancients:shrine:"+slug,statueId:"ancients:statue:"+slug,blessingId:"ancients:blessing:"+slug,provisionalEffects:Object.freeze(effects),microvoxels:sculpt(spec,palette),emission:Object.freeze({dormant:0,awakened:.35}),placement:"natural-only-candidate",drops:Object.freeze([]),craftable:false,inventoryAcquisition:false,relocatable:false})))}
export const ancientCatalog=makeCatalog(rows,palette);
