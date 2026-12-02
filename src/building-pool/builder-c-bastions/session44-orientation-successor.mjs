import {getBuilderCSession43Commerce} from './session43-commerce.mjs';
export const ALTERNATE_ANCHORS={
  "r2:general-store:mountain:small:03": {
    "17,2,12": 1,
    "10,2,13": 1,
    "35,2,16": 1,
    "40,2,18": 1,
    "39,2,35": 1,
    "27,2,38": 1
  },
  "r2:magic-shop:enchanted-forest:small:04": {
    "23,2,12": 1,
    "7,2,21": 1,
    "14,2,21": 1,
    "25,2,22": 1,
    "42,2,25": 1,
    "46,2,30": 1,
    "24,2,43": 1,
    "14,2,44": 1
  }
};
export function getBuilderCSession44OrientationSuccessors(){return getBuilderCSession43Commerce().map(bp=>{const m=ALTERNATE_ANCHORS[bp.id];let n=0;const voxels=bp.voxels.map(v=>{const y=m[[v.x,v.y,v.z].join(',')];if(y===undefined)return v;if(v.kind!=='fixture'||v.orientation!==undefined)throw Error('predecessor mismatch');n++;return {...v,orientation:y}});if(n!==Object.keys(m).length)throw Error('missing anchor');return {...bp,voxels};});}
