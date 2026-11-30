import {getBuilderASession34} from './session34-commerce.mjs';
import {reinforceDeck} from './session12-support-successors.mjs';
// Exact S36 primary reinforcement admission. No alternate posts were necessary.
const EXPECTED={
  "r2:pet-shop:desert:medium:03": [
    {
      "x": 17,
      "z": 11,
      "roofElevation": 6
    },
    {
      "x": 14,
      "z": 14,
      "roofElevation": 6
    }
  ],
  "r2:bakery:temperate:medium:04": [
    {
      "x": 16,
      "z": 11,
      "roofElevation": 6
    }
  ]
};
export function getBuilderASession36SupportSuccessors(){return getBuilderASession34().map(bp=>{const r=reinforceDeck(bp);if(JSON.stringify(r.posts)!==JSON.stringify(EXPECTED[bp.id])||r.afterBeyondTarget!==0)throw Error('S36 support admission drift');return r.blueprint;});}
