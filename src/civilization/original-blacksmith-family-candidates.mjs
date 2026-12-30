import {practicalForgePin} from './practical-forge-bearing-pins.mjs';
import {laterLayoutForgeCandidates} from './original-blacksmith-later-layout-candidates.mjs';
import {secondLayoutForgeCandidates} from './original-blacksmith-second-layout-candidates.mjs';
/* Source-specific approval Hunter Dec 26 20:28:59 UTC, five requested. Three stone and two native-verified wood-deck fixture variants; job eligibility still requires real site proof. */
export const familyForgeCandidates=Object.freeze([
  ...secondLayoutForgeCandidates,
  ...laterLayoutForgeCandidates,
  {
    "canonicalId": "r3a:blacksmith:temperate:medium:1",
    "producerId": "r3:blacksmith:temperate:medium:1",
    "sourceVersion": "2a6f3cf43ed060f95bfb7db86a4af3f28f03d80f3d7819d2849d817306da22df",
    "biome": "temperate",
    "size": "medium",
    "classification": "village",
    "turns": 0,
    "entrance": [
      8,
      2,
      19
    ],
    "placementContractSha256": "06d5351344a213c3604701280ba5027711535d02609034bf3a23da6ac31559ca",
    "stockPolicyRevision": "adventure:ad6:temperate-blacksmith-medium-workday-v1"
  },
  {
    "canonicalId": "r3:blacksmith:temperate:large:1",
    "producerId": "r3:blacksmith:temperate:large:1",
    "sourceVersion": "bd501cd9e4faa68073d5e08715f1136ed43c141674b9953f281f2dd50f2adf70",
    "biome": "temperate",
    "size": "large",
    "classification": "town",
    "turns": 0,
    "entrance": [
      10,
      2,
      23
    ],
    "placementContractSha256": "cfa2583de398e4ea4724fd4007db0555e4327967e8ef47b485c4414c73cf97f8",
    "stockPolicyRevision": "adventure:ad6:temperate-blacksmith-large-workday-v1"
  },
  {
    "canonicalId": "r3:blacksmith:snow:large:1",
    "producerId": "r3:blacksmith:snow:large:1",
    "sourceVersion": "9fe9043395df9e3877ab99546fe3e3281ddc230f2826c861965f662cb8e956f8",
    "biome": "snow",
    "size": "large",
    "classification": "town",
    "turns": 0,
    "entrance": [
      10,
      2,
      25
    ],
    "placementContractSha256": "7e6c175936fd5650a718f3a97e0e7f1e3ea5fa6d7ac58adae41a598ad0a3ca55",
    "stockPolicyRevision": "adventure:ad6:snow-blacksmith-large-workday-v1"
  }
,
  {
    "canonicalId": "r3:blacksmith:enchanted-forest:small:1",
    "producerId": "r3:blacksmith:enchanted-forest:small:1",
    "sourceVersion": "60eaa0da800ff1ef96af825a6eefc177c8505b1a455d0501b4c0853fbdd4490f",
    "biome": "enchanted-forest",
    "size": "small",
    "classification": "village",
    "turns": 0,
    "entrance": [
      7,
      2,
      16
    ],
    "placementContractSha256": "ac43cd6a008e1f75284973ed94f154d60adb66e48637351105b57ea111de660d",
    "deck": "full-wood",
    "stockPolicyRevision": "adventure:ad6:enchanted-forest-blacksmith-small-workday-v1"
  },
  {
    "canonicalId": "r3:blacksmith:enchanted-forest:medium:1",
    "producerId": "r3:blacksmith:enchanted-forest:medium:1",
    "sourceVersion": "0e858924077d73b9f07d5c26a1ac80f4e7471f7d3fe3e20f36f0fc0517bb141b",
    "biome": "enchanted-forest",
    "size": "medium",
    "classification": "village",
    "turns": 0,
    "entrance": [
      9,
      2,
      20
    ],
    "placementContractSha256": "a93be3e498453b9f3e2e7f57efa649b7b7a787a43ef970e870b3580d52195c25",
    "deck": "full-wood",
    "stockPolicyRevision": "adventure:ad6:enchanted-forest-blacksmith-medium-workday-v1"
  },
  {
    "canonicalId": "r3a:blacksmith:enchanted-forest:large:1",
    "producerId": "r3:blacksmith:enchanted-forest:large:1",
    "sourceVersion": "0532a97fb73341da16ea9f9aa13c9ff8dae1577177f9fa17826361abc16bc374",
    "biome": "enchanted-forest",
    "size": "large",
    "classification": "town",
    "turns": 0,
    "entrance": [
      11,
      2,
      24
    ],
    "placementContractSha256": "92c9e2ad2cd56483749809bd6599f2a9245e4a51e23a2480859fae8ee529e244",
    "deck": "full-wood",
    "stockPolicyRevision": "adventure:ad6:enchanted-forest-blacksmith-large1-workday-v1"
  },
{
  "canonicalId": "r3:blacksmith:mountain:large:1",
  "producerId": "r3:blacksmith:mountain:large:1",
  "sourceVersion": "745c008940bd86a155e8ab37dd447146b3b1532473f8853ca0c51dbd95253e59",
  "biome": "mountain",
  "size": "large",
  "classification": "town",
  "turns": 0,
  "entrance": [
    12,
    2,
    26
  ],
  "placementContractSha256": "269364c9a21c43cb3051773fdc886cce15edcf01da7915aa1b78552e9f6cd71b",
  "stockPolicyRevision": "adventure:ad6:mountain-blacksmith-large1-workday-v1"
}
].map(row=>{const p=practicalForgePin(row.canonicalId);if(!p||row.sourceVersion===p.sourceVersion)return Object.freeze({...row,entrance:Object.freeze(row.entrance)});if(row.sourceVersion!==p.previous||row.placementContractSha256!==p.oldContract||p.historicalRole?.sourceVersion!==row.sourceVersion)throw Error('Wrong practical generic forge predecessor');return Object.freeze({...p.newRole,entrance:Object.freeze(p.newRole.entrance)});}));
export const familyForgeForId=id=>familyForgeCandidates.find(r=>r.canonicalId===id);
export const familyForgeForProducer=(producerId,sourceVersion)=>familyForgeCandidates.find(r=>r.producerId===producerId&&r.sourceVersion===sourceVersion);
export const familyForgeStockPolicy=id=>familyForgeForId(id)?.stockPolicyRevision;
