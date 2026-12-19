// GH1–GH3 transferred definitions. Artifice item v1; no runtime registration or reward authority.
// Source references are candidate diagnostics only, never proof of eligibility.
const freeze=v=>{if(v&&typeof v==='object'&&!Object.isFrozen(v)){for(const x of Object.values(v))freeze(x);Object.freeze(v);}return v;};
export const harvestCatalog=freeze([
  {
    "schemaVersion": 1,
    "id": "artifice:consumable:fiber-lure",
    "name": "Fiber Lure",
    "description": "A small tied fiber lure intended to attract fish.",
    "category": "fishing-bait",
    "rarity": "common",
    "tier": 0,
    "stackMax": 64,
    "icon": "assets/age-of-artifice/tc/harvest-fiber-lure.svg",
    "tags": [
      "fishing",
      "bait"
    ],
    "owner": "harvest",
    "slot": "TC3",
    "authority": "candidate-only",
    "acquisition": {
      "status": "pending-owner-mapping",
      "sourceKind": "crafted-bait",
      "sourceRef": null,
      "reason": "Recipe and bait consumption policy not approved."
    },
    "operation": "fishing",
    "requirements": {
      "status": "pending-owner-mapping"
    }
  },
  {
    "schemaVersion": 1,
    "id": "artifice:material:buried-pottery-fragment",
    "name": "Buried Pottery Fragment",
    "description": "A weathered piece of fired pottery intended as an excavation-specific find.",
    "category": "excavation-find",
    "rarity": "common",
    "tier": 0,
    "stackMax": 32,
    "icon": "assets/age-of-artifice/rm/harvest-buried-pottery-fragment.svg",
    "tags": [
      "excavation",
      "artifact"
    ],
    "owner": "harvest",
    "slot": "RM1",
    "authority": "candidate-only",
    "acquisition": {
      "status": "pending-owner-mapping",
      "sourceKind": "buried-find",
      "sourceRef": null,
      "reason": "No approved archaeological deposit or buried-find mapping; generic ore must not be relabeled."
    }
  },
  {
    "schemaVersion": 1,
    "id": "artifice:material:button-mushroom",
    "name": "Button Mushroom",
    "description": "A pale rounded fungal cap and short stem, collected as raw material.",
    "category": "fungus",
    "rarity": "common",
    "tier": 0,
    "stackMax": 32,
    "icon": "assets/age-of-artifice/rm/harvest-button-mushroom.svg",
    "tags": [
      "foraging",
      "fungal"
    ],
    "owner": "harvest",
    "slot": "RM5",
    "authority": "candidate-only",
    "acquisition": {
      "status": "pending-owner-mapping",
      "sourceKind": "planned-fungal-candidate",
      "sourceRef": "scene48:button-mushroom",
      "reason": "Original scenery diagnostic only; residency, eligibility and depletion not approved."
    }
  },
  {
    "schemaVersion": 1,
    "id": "artifice:material:oasis-perch",
    "name": "Oasis Perch",
    "description": "A small bronze-green freshwater catch intended for early fishing.",
    "category": "raw-catch",
    "rarity": "common",
    "tier": 0,
    "stackMax": 32,
    "icon": "assets/age-of-artifice/rm/harvest-oasis-perch.svg",
    "tags": [
      "fishing",
      "raw"
    ],
    "owner": "harvest",
    "slot": "RM6",
    "authority": "candidate-only",
    "acquisition": {
      "status": "pending-owner-mapping",
      "sourceKind": "natural-water",
      "sourceRef": null,
      "reason": "No approved fishable source or species population yet."
    }
  },
  {
    "schemaVersion": 1,
    "id": "artifice:material:wild-mint-leaf",
    "name": "Wild Mint Leaf",
    "description": "A fragrant leafy herb intended for hand gathering or careful cutting.",
    "category": "herb",
    "rarity": "common",
    "tier": 0,
    "stackMax": 64,
    "icon": "assets/age-of-artifice/rm/harvest-wild-mint-leaf.svg",
    "tags": [
      "foraging",
      "botanical"
    ],
    "owner": "harvest",
    "slot": "RM5",
    "authority": "candidate-only",
    "acquisition": {
      "status": "pending-owner-mapping",
      "sourceKind": "natural-herb",
      "sourceRef": null,
      "reason": "No approved original herb instance mapping yet."
    }
  },
  {
    "schemaVersion": 1,
    "id": "artifice:tool:excavation-trowel",
    "name": "Excavation Trowel",
    "description": "A pointed hand tool for careful excavation rather than ordinary voxel mining.",
    "category": "excavation",
    "rarity": "common",
    "tier": 0,
    "stackMax": 1,
    "icon": "assets/age-of-artifice/tc/harvest-excavation-trowel.svg",
    "tags": [
      "excavation",
      "starter"
    ],
    "owner": "harvest",
    "slot": "TC4",
    "authority": "candidate-only",
    "acquisition": {
      "status": "pending-owner-mapping",
      "sourceKind": "crafted-tool",
      "sourceRef": null,
      "reason": "Recipe and materials require crafting owner approval."
    },
    "operation": "excavation",
    "candidateStats": {
      "durabilityMax": 24,
      "actionTicks": 16
    },
    "requirements": {
      "status": "pending-owner-mapping"
    }
  },
  {
    "schemaVersion": 1,
    "id": "artifice:tool:foragers-sickle",
    "name": "Forager's Sickle",
    "description": "A compact curved cutting tool for gathering delicate vegetation.",
    "category": "foraging",
    "rarity": "common",
    "tier": 0,
    "stackMax": 1,
    "icon": "assets/age-of-artifice/tc/harvest-foragers-sickle.svg",
    "tags": [
      "foraging",
      "starter"
    ],
    "owner": "harvest",
    "slot": "TC4",
    "authority": "candidate-only",
    "acquisition": {
      "status": "pending-owner-mapping",
      "sourceKind": "crafted-tool",
      "sourceRef": null,
      "reason": "Recipe and materials require crafting owner approval."
    },
    "operation": "foraging",
    "candidateStats": {
      "durabilityMax": 24,
      "actionTicks": 16
    },
    "requirements": {
      "status": "pending-owner-mapping"
    }
  },
  {
    "schemaVersion": 1,
    "id": "artifice:tool:reed-fishing-rod",
    "name": "Reed Fishing Rod",
    "description": "A light flexible pole with a line and small hook for starter fishing.",
    "category": "fishing",
    "rarity": "common",
    "tier": 0,
    "stackMax": 1,
    "icon": "assets/age-of-artifice/tc/harvest-reed-fishing-rod.svg",
    "tags": [
      "fishing",
      "starter"
    ],
    "owner": "harvest",
    "slot": "TC3",
    "authority": "candidate-only",
    "acquisition": {
      "status": "pending-owner-mapping",
      "sourceKind": "crafted-tool",
      "sourceRef": null,
      "reason": "Recipe, ingredients and acquisition require crafting owner approval."
    },
    "operation": "fishing",
    "candidateStats": {
      "durabilityMax": 30,
      "actionTicks": 20
    },
    "requirements": {
      "status": "pending-owner-mapping"
    }
  }
]);
export function findHarvestItem(id){return harvestCatalog.find(row=>row.id===id)??null;}
