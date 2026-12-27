// Four reserved GH starter recipes; quantities and durations are provisional balancing.
// Existing CP craftPreview is the reducer; station and material acquisition are not live.
const freeze=v=>{if(v&&typeof v==='object'&&!Object.isFrozen(v)){for(const x of Object.values(v))freeze(x);Object.freeze(v);}return v;};
export const harvestRecipes=freeze([
  {
    "schemaVersion": 1,
    "id": "artifice:recipe:reed-fishing-rod",
    "stationRef": "artifice:candidate-station:handcraft",
    "ingredients": [
      {
        "itemId": "artifice:material:dry-twig",
        "quantity": 3
      },
      {
        "itemId": "artifice:material:plant-fiber",
        "quantity": 3
      },
      {
        "itemId": "artifice:material:flint-shard",
        "quantity": 1
      }
    ],
    "outputs": [
      {
        "itemId": "artifice:tool:reed-fishing-rod",
        "quantity": 1
      }
    ],
    "durationTicks": 20,
    "requirements": {
      "status": "pending-owner-mapping"
    },
    "unlock": {
      "kind": "candidate-starter"
    },
    "authority": "isolated-candidate",
    "slot": "CP5 GH1-01"
  },
  {
    "schemaVersion": 1,
    "id": "artifice:recipe:fiber-lure",
    "stationRef": "artifice:candidate-station:handcraft",
    "ingredients": [
      {
        "itemId": "artifice:material:plant-fiber",
        "quantity": 2
      }
    ],
    "outputs": [
      {
        "itemId": "artifice:consumable:fiber-lure",
        "quantity": 1
      }
    ],
    "durationTicks": 5,
    "requirements": {
      "status": "pending-owner-mapping"
    },
    "unlock": {
      "kind": "candidate-starter"
    },
    "authority": "isolated-candidate",
    "slot": "CP5 GH1-02"
  },
  {
    "schemaVersion": 1,
    "id": "artifice:recipe:foragers-sickle",
    "stationRef": "artifice:candidate-station:handcraft",
    "ingredients": [
      {
        "itemId": "artifice:material:dry-twig",
        "quantity": 1
      },
      {
        "itemId": "artifice:material:plant-fiber",
        "quantity": 1
      },
      {
        "itemId": "artifice:material:flint-shard",
        "quantity": 2
      }
    ],
    "outputs": [
      {
        "itemId": "artifice:tool:foragers-sickle",
        "quantity": 1
      }
    ],
    "durationTicks": 16,
    "requirements": {
      "status": "pending-owner-mapping"
    },
    "unlock": {
      "kind": "candidate-starter"
    },
    "authority": "isolated-candidate",
    "slot": "CP5 GH2-01"
  },
  {
    "schemaVersion": 1,
    "id": "artifice:recipe:excavation-trowel",
    "stationRef": "artifice:candidate-station:handcraft",
    "ingredients": [
      {
        "itemId": "artifice:material:dry-twig",
        "quantity": 1
      },
      {
        "itemId": "artifice:material:plant-fiber",
        "quantity": 1
      },
      {
        "itemId": "artifice:material:flint-shard",
        "quantity": 2
      }
    ],
    "outputs": [
      {
        "itemId": "artifice:tool:excavation-trowel",
        "quantity": 1
      }
    ],
    "durationTicks": 16,
    "requirements": {
      "status": "pending-owner-mapping"
    },
    "unlock": {
      "kind": "candidate-starter"
    },
    "authority": "isolated-candidate",
    "slot": "CP5 GH3-01"
  }
]);
