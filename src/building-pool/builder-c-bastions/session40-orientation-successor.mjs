import {getBuilderCSession36SemanticSuccessors} from './session36-semantic-successor.mjs';
import {getBuilderCSession37Commerce} from './session37-commerce.mjs';
export const ALTERNATE_ANCHORS={
  "r2:pet-shop:desert:large:04": {
    "28,2,11": 1,
    "48,2,11": 1,
    "9,2,25": 1,
    "20,2,38": 1,
    "46,2,39": 1,
    "64,2,39": 1,
    "74,2,39": 1,
    "55,2,56": 1,
    "9,2,57": 1,
    "59,2,67": 1
  },
  "r2:potion-shop:snow:small:05": {
    "8,2,13": 1,
    "14,2,15": 1,
    "31,2,17": 1,
    "39,2,19": 1,
    "39,2,37": 1,
    "24,2,39": 1,
    "13,2,40": 1
  },
  "r2:magic-shop:temperate:medium:02": {
    "10,2,15": 1,
    "18,2,17": 1,
    "44,2,18": 1,
    "53,2,20": 1,
    "15,2,46": 1,
    "29,2,46": 1,
    "47,2,51": 1,
    "54,2,52": 1,
    "13,2,54": 1
  },
  "r2:potion-shop:desert:small:02": {
    "10,2,10": 1,
    "29,2,10": 1,
    "10,2,21": 1,
    "23,2,26": 1,
    "35,2,29": 1,
    "39,2,32": 1,
    "18,2,34": 1,
    "11,2,35": 1
  }
};
export function getBuilderCSession40OrientationSuccessors(){return [...getBuilderCSession36SemanticSuccessors(),...getBuilderCSession37Commerce()].map(b=>{const m=ALTERNATE_ANCHORS[b.id];let n=0;const voxels=b.voxels.map(v=>{const y=m[[v.x,v.y,v.z].join(',')];if(y===undefined)return v;if(v.kind!=='fixture'||v.orientation!==undefined)throw Error('predecessor mismatch');n++;return {...v,orientation:y}});if(n!==Object.keys(m).length)throw Error('missing anchor');return {...b,voxels};});}
