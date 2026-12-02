import {getBuilderCSession29Commerce} from './session29-commerce.mjs';
export const ALTERNATE_ANCHORS={
  "r2:general-store:mountain:medium:02": {
    "12,2,12": 1,
    "25,2,13": 1,
    "12,2,38": 1,
    "32,2,39": 1,
    "53,2,46": 1,
    "18,2,55": 1
  },
  "r2:magic-shop:desert:small:02": {
    "34,2,12": 1,
    "8,2,13": 1,
    "37,2,17": 1,
    "21,2,36": 1
  },
  "r2:pet-shop:snow:medium:04": {
    "27,2,11": 1,
    "42,2,12": 1,
    "15,2,39": 1,
    "52,2,39": 1,
    "43,2,40": 1,
    "25,2,42": 1,
    "45,2,55": 1,
    "24,2,56": 1
  }
};
export function getBuilderCSession45EarlyOrientationSuccessors(){return getBuilderCSession29Commerce().map(bp=>{const m=ALTERNATE_ANCHORS[bp.id];let n=0;const voxels=bp.voxels.map(v=>{const y=m[[v.x,v.y,v.z].join(',')];if(y===undefined)return v;if(v.kind!=='fixture'||v.orientation!==undefined)throw Error('predecessor mismatch');n++;return {...v,orientation:y}});if(n!==Object.keys(m).length)throw Error('missing anchor');return {...bp,voxels};});}
