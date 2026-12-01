import {getBuilderCSession44Commerce} from './session44-commerce.mjs';
export const ALTERNATE_ANCHORS={
  "r2:pet-shop:mountain:medium:02": {
    "12,2,15": 1,
    "27,2,16": 1,
    "56,2,36": 1,
    "23,2,41": 1,
    "36,2,44": 1,
    "12,2,46": 1,
    "40,2,46": 1,
    "64,2,46": 1,
    "61,2,51": 1
  },
  "r2:magic-shop:enchanted-forest:medium:03": {
    "16,2,12": 1,
    "43,2,16": 1,
    "21,2,18": 1,
    "56,2,19": 1,
    "15,2,27": 1,
    "40,2,44": 1,
    "12,2,48": 1,
    "53,2,48": 1,
    "16,2,57": 1
  }
};
export function getBuilderCSession46OrientationSuccessors(){return getBuilderCSession44Commerce().map(bp=>{const m=ALTERNATE_ANCHORS[bp.id];let n=0;const voxels=bp.voxels.map(v=>{const y=m[[v.x,v.y,v.z].join(',')];if(y===undefined)return v;if(v.kind!=='fixture'||v.orientation!==undefined)throw Error('predecessor mismatch');n++;return {...v,orientation:y}});if(n!==Object.keys(m).length)throw Error('missing anchor');return {...bp,voxels};});}
