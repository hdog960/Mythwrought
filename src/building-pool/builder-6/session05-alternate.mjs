import {getBuilderCSession47Commerce} from '../builder-c-bastions/session47-commerce.mjs';
export const ALTERNATE_ANCHORS={
  "r2:pet-shop:enchanted-forest:large:02": {
    "14,2,17": 1,
    "28,2,19": 1,
    "18,2,25": 1,
    "18,2,48": 1,
    "60,2,53": 1,
    "29,2,54": 1,
    "73,2,54": 1,
    "89,2,54": 1,
    "32,2,61": 1,
    "68,2,66": 1,
    "57,2,88": 1,
    "81,2,89": 1
  },
  "r2:magic-shop:mountain:large:01": {
    "53,2,15": 1,
    "70,2,15": 1,
    "17,2,19": 1,
    "24,2,28": 1,
    "61,2,28": 1,
    "17,2,42": 1,
    "66,2,53": 1,
    "93,2,57": 1,
    "84,2,61": 1,
    "24,2,67": 1,
    "35,2,73": 1,
    "16,2,93": 1,
    "43,2,93": 1
  }
};
export function getBuilder6AlternateSuccessors(){return getBuilderCSession47Commerce().map(bp=>{const choices=ALTERNATE_ANCHORS[bp.id];let n=0;const voxels=bp.voxels.map(v=>{const k=[v.x,v.y,v.z].join(',');if(!Object.hasOwn(choices,k))return v;if(v.kind!=='fixture'||v.orientation!==undefined)throw Error('predecessor mismatch');n++;return {...v,orientation:choices[k]};});if(n!==Object.keys(choices).length)throw Error('missing fixture');return {...bp,voxels};});}
