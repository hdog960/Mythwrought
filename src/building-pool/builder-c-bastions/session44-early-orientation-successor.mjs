import {getBuilderCSession30Commerce} from './session30-commerce.mjs';
export const ALTERNATE_ANCHORS={
  "r2:general-store:temperate:small:03": {
    "12,2,8": 1,
    "32,2,14": 1,
    "8,2,15": 1,
    "39,2,16": 1,
    "25,2,38": 1,
    "36,2,39": 1
  },
  "r2:pet-shop:snow:small:01": {
    "15,2,8": 1,
    "34,2,8": 1,
    "8,2,30": 1,
    "16,2,33": 1,
    "33,2,34": 1,
    "26,2,35": 1
  }
};
export function getBuilderCSession44EarlyOrientationSuccessors(){return getBuilderCSession30Commerce().map(bp=>{const m=ALTERNATE_ANCHORS[bp.id];let n=0;const voxels=bp.voxels.map(v=>{const y=m[[v.x,v.y,v.z].join(',')];if(y===undefined)return v;if(v.kind!=='fixture'||v.orientation!==undefined)throw Error('predecessor mismatch');n++;return {...v,orientation:y}});if(n!==Object.keys(m).length)throw Error('missing anchor');return {...bp,voxels};});}
