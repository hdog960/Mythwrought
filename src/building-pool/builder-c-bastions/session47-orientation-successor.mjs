import {getBuilderCSession45Commerce} from './session45-commerce.mjs';
export const ALTERNATE_ANCHORS={
  "r2:magic-shop:snow:large:03": {
    "17,2,15": 1,
    "29,2,16": 1,
    "59,2,17": 1,
    "78,2,17": 1,
    "17,2,24": 1,
    "69,2,28": 1,
    "70,2,58": 1,
    "86,2,60": 1,
    "25,2,65": 1,
    "75,2,68": 1,
    "40,2,70": 1,
    "29,2,87": 1
  },
  "r2:potion-shop:temperate:medium:02": {
    "14,2,15": 1,
    "47,2,15": 1,
    "61,2,17": 1,
    "21,2,19": 1,
    "15,2,28": 1,
    "42,2,48": 1,
    "60,2,48": 1,
    "13,2,49": 1,
    "16,2,56": 1
  }
};
export function getBuilderCSession47OrientationSuccessors(){return getBuilderCSession45Commerce().map(bp=>{const m=ALTERNATE_ANCHORS[bp.id];let n=0;const voxels=bp.voxels.map(v=>{const y=m[[v.x,v.y,v.z].join(',')];if(y===undefined)return v;if(v.kind!=='fixture'||v.orientation!==undefined)throw Error('predecessor mismatch');n++;return {...v,orientation:y}});if(n!==Object.keys(m).length)throw Error('missing anchor');return {...bp,voxels};});}
