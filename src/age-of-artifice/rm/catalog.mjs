// Artifice item contract v1 — isolated candidate, no runtime authority (#521).
export function validateItemCatalog(records){const allowed=new Set(["common","uncommon","rare","epic","legendary","mythic"]);const pattern=/^artifice:(material|equipment|tool|consumable):[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;const owners={material:"rm",equipment:"wa",tool:"tc",consumable:"tc"};const str=v=>typeof v==="string"&&v.trim().length>0&&v.length<=512;const int=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;const unique=new Set();const icons=new Set();if(!Array.isArray(records)||records.length>4096)throw new TypeError("invalid catalog");for(const item of records){if(!item||item.schemaVersion!==1||!pattern.test(item.id)||unique.has(item.id)||!str(item.name)||!str(item.description)||!str(item.category)||!allowed.has(item.rarity)||!int(item.tier,0,5)||!int(item.stackMax,1,999)||!Array.isArray(item.tags)||item.tags.length>32||item.tags.some(t=>!str(t))||new Set(item.tags).size!==item.tags.length)throw new TypeError("invalid item");const type=item.id.split(":")[1];if((type==="equipment"||type==="tool")&&item.stackMax!==1)throw new TypeError("durable item stack");const prefix=`assets/age-of-artifice/${owners[type]}/`;if(typeof item.icon!=="string"||!item.icon.startsWith(prefix)||!(/^[a-z0-9][a-z0-9-]*\.(svg|png)$/.test(item.icon.slice(prefix.length)))||icons.has(item.icon))throw new TypeError("invalid or duplicate icon");unique.add(item.id);icons.add(item.icon);}return records.map(i=>i.id).sort();}
export const catalog = [
  {
    "schemaVersion": 1,
    "id": "artifice:material:clay-blank",
    "name": "Clay Blank",
    "description": "A flattened unfired clay piece for later shaping.",
    "category": "sediment",
    "rarity": "common",
    "tier": 0,
    "stackMax": 64,
    "icon": "assets/age-of-artifice/rm/clay-blank.svg",
    "tags": [
      "unfired",
      "shaped"
    ],
    "properties": [
      "unfired",
      "shaped"
    ],
    "acquisition": {
      "status": "pending-owner-mapping",
      "proposal": "Shape existing clay lump."
    },
    "intendedUses": [
      "ceramics"
    ]
  },
  {
    "schemaVersion": 1,
    "id": "artifice:material:clay-coil",
    "name": "Clay Coil",
    "description": "Rolled clay ready to form walls of unfired vessels.",
    "category": "sediment",
    "rarity": "common",
    "tier": 0,
    "stackMax": 64,
    "icon": "assets/age-of-artifice/rm/clay-coil.svg",
    "tags": [
      "sediment",
      "intermediate"
    ],
    "properties": [
      "vessel shaping"
    ],
    "acquisition": {
      "status": "pending-owner-mapping",
      "proposal": "Candidate transformation of artifice:material:clay-lump"
    },
    "intendedUses": [
      "vessel shaping"
    ]
  },
  {
    "schemaVersion": 1,
    "id": "artifice:material:clay-lump",
    "name": "Clay Lump",
    "description": "Soft earthy sediment that can be shaped and fired.",
    "category": "sediment",
    "rarity": "common",
    "tier": 0,
    "stackMax": 64,
    "icon": "assets/age-of-artifice/rm/clay-lump.svg",
    "tags": [
      "clay",
      "malleable"
    ],
    "properties": [
      "malleable"
    ],
    "acquisition": {
      "status": "pending-owner-mapping",
      "proposal": "Gathering from suitable sediment; owner mapping pending."
    },
    "intendedUses": [
      "ceramics",
      "molds"
    ]
  },
  {
    "schemaVersion": 1,
    "id": "artifice:material:cordage",
    "name": "Cordage",
    "description": "Twisted plant strands for durable bindings.",
    "category": "fiber",
    "rarity": "common",
    "tier": 0,
    "stackMax": 64,
    "icon": "assets/age-of-artifice/rm/cordage.svg",
    "tags": [
      "binding",
      "twisted"
    ],
    "properties": [
      "binding",
      "twisted"
    ],
    "acquisition": {
      "status": "pending-owner-mapping",
      "proposal": "Twist existing plant fiber."
    },
    "intendedUses": [
      "lashings"
    ]
  },
  {
    "schemaVersion": 1,
    "id": "artifice:material:dry-twig",
    "name": "Dry Twig",
    "description": "A light woody branch useful in basic assembly.",
    "category": "wood",
    "rarity": "common",
    "tier": 0,
    "stackMax": 64,
    "icon": "assets/age-of-artifice/rm/dry-twig.svg",
    "tags": [
      "twig",
      "lightweight"
    ],
    "properties": [
      "lightweight"
    ],
    "acquisition": {
      "status": "pending-owner-mapping",
      "proposal": "Deadwood gathering candidate; source owner mapping pending."
    },
    "intendedUses": [
      "handles",
      "basic crafting"
    ]
  },
  {
    "schemaVersion": 1,
    "id": "artifice:material:fiber-mat",
    "name": "Fiber Mat",
    "description": "Interwoven plant strands forming a flexible sheet.",
    "category": "fiber",
    "rarity": "common",
    "tier": 0,
    "stackMax": 64,
    "icon": "assets/age-of-artifice/rm/fiber-mat.svg",
    "tags": [
      "fiber",
      "intermediate"
    ],
    "properties": [
      "padding"
    ],
    "acquisition": {
      "status": "pending-owner-mapping",
      "proposal": "Candidate transformation of artifice:material:plant-fiber"
    },
    "intendedUses": [
      "padding"
    ]
  },
  {
    "schemaVersion": 1,
    "id": "artifice:material:flint-flake",
    "name": "Flint Flake",
    "description": "A thin knapped stone fragment for fine cutting.",
    "category": "stone",
    "rarity": "common",
    "tier": 0,
    "stackMax": 64,
    "icon": "assets/age-of-artifice/rm/flint-flake.svg",
    "tags": [
      "knapped",
      "sharp"
    ],
    "properties": [
      "knapped",
      "sharp"
    ],
    "acquisition": {
      "status": "pending-owner-mapping",
      "proposal": "Knapping existing flint shard."
    },
    "intendedUses": [
      "fine cutting"
    ]
  },
  {
    "schemaVersion": 1,
    "id": "artifice:material:flint-shard",
    "name": "Flint Shard",
    "description": "A sharp fractured stone suitable for simple edge tools.",
    "category": "stone",
    "rarity": "common",
    "tier": 0,
    "stackMax": 64,
    "icon": "assets/age-of-artifice/rm/flint-shard.svg",
    "tags": [
      "flint",
      "brittle"
    ],
    "properties": [
      "brittle"
    ],
    "acquisition": {
      "status": "pending-owner-mapping",
      "proposal": "Stone gathering candidate; source owner mapping pending."
    },
    "intendedUses": [
      "starter blades",
      "striking"
    ]
  },
  {
    "schemaVersion": 1,
    "id": "artifice:material:plant-fiber",
    "name": "Plant Fiber",
    "description": "Flexible dried strands for binding and weaving.",
    "category": "fiber",
    "rarity": "common",
    "tier": 0,
    "stackMax": 64,
    "icon": "assets/age-of-artifice/rm/plant-fiber.svg",
    "tags": [
      "fiber",
      "flexible"
    ],
    "properties": [
      "flexible"
    ],
    "acquisition": {
      "status": "pending-owner-mapping",
      "proposal": "Vegetation gathering candidate; source owner mapping pending."
    },
    "intendedUses": [
      "cordage",
      "cloth"
    ]
  },
  {
    "schemaVersion": 1,
    "id": "artifice:material:splitwood-slat",
    "name": "Splitwood Slat",
    "description": "A narrow flattened piece of split wood.",
    "category": "wood",
    "rarity": "common",
    "tier": 0,
    "stackMax": 64,
    "icon": "assets/age-of-artifice/rm/splitwood-slat.svg",
    "tags": [
      "wood",
      "intermediate"
    ],
    "properties": [
      "panel assembly"
    ],
    "acquisition": {
      "status": "pending-owner-mapping",
      "proposal": "Candidate transformation of artifice:material:dry-twig"
    },
    "intendedUses": [
      "panel assembly"
    ]
  },
  {
    "schemaVersion": 1,
    "id": "artifice:material:stone-grit",
    "name": "Stone Grit",
    "description": "Coarse crushed flint particles for abrasion.",
    "category": "stone",
    "rarity": "common",
    "tier": 0,
    "stackMax": 64,
    "icon": "assets/age-of-artifice/rm/stone-grit.svg",
    "tags": [
      "stone",
      "intermediate"
    ],
    "properties": [
      "abrasive shaping"
    ],
    "acquisition": {
      "status": "pending-owner-mapping",
      "proposal": "Candidate transformation of artifice:material:flint-shard"
    },
    "intendedUses": [
      "abrasive shaping"
    ]
  },
  {
    "schemaVersion": 1,
    "id": "artifice:material:wooden-peg",
    "name": "Wooden Peg",
    "description": "A tapered wooden fastener for simple joints.",
    "category": "wood",
    "rarity": "common",
    "tier": 0,
    "stackMax": 64,
    "icon": "assets/age-of-artifice/rm/wooden-peg.svg",
    "tags": [
      "fastener",
      "tapered"
    ],
    "properties": [
      "fastener",
      "tapered"
    ],
    "acquisition": {
      "status": "pending-owner-mapping",
      "proposal": "Shape existing dry twig."
    },
    "intendedUses": [
      "joinery"
    ]
  }
];
