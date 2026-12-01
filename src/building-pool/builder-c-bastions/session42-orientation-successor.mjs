import {getBuilderCSession40Commerce} from './session40-commerce.mjs';
import {getBuilderCSession41Commerce} from './session41-commerce.mjs';
export const ALTERNATE_ANCHORS={
  "r2:potion-shop:temperate:small:03": {
    "8,2,14": 1,
    "32,2,15": 1,
    "40,2,15": 1,
    "16,2,18": 1,
    "11,2,26": 1,
    "16,2,39": 1,
    "29,2,40": 1
  },
  "r2:pet-shop:enchanted-forest:small:04": {
    "20,2,12": 1,
    "29,2,14": 1,
    "10,2,33": 1,
    "34,2,34": 1,
    "17,2,38": 1,
    "24,2,38": 1,
    "42,2,39": 1
  },
  "r2:potion-shop:mountain:small:03": {
    "10,2,13": 1,
    "20,2,14": 1,
    "17,2,17": 1,
    "39,2,32": 1,
    "17,2,34": 1,
    "25,2,37": 1,
    "43,2,37": 1
  },
  "r2:pet-shop:temperate:small:03": {
    "17,2,12": 1,
    "32,2,12": 1,
    "11,2,33": 1,
    "34,2,33": 1,
    "20,2,36": 1,
    "43,2,40": 1,
    "36,2,43": 1
  }
};
export function getBuilderCSession42OrientationSuccessors(){return [...getBuilderCSession40Commerce(),...getBuilderCSession41Commerce()].map(b=>{const m=ALTERNATE_ANCHORS[b.id];let n=0;const voxels=b.voxels.map(v=>{const y=m[[v.x,v.y,v.z].join(',')];if(y===undefined)return v;if(v.kind!=='fixture'||v.orientation!==undefined)throw Error('predecessor mismatch');n++;return {...v,orientation:y}});if(n!==Object.keys(m).length)throw Error('missing anchor');return {...b,voxels};});}
