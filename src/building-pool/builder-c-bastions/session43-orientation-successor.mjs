import {getBuilderCSession42Commerce} from './session42-commerce.mjs';
export const ALTERNATE_ANCHORS={
  "r2:magic-shop:snow:medium:04": {
    "27,2,12": 1,
    "37,2,15": 1,
    "10,2,21": 1,
    "13,2,25": 1,
    "59,2,38": 1,
    "40,2,42": 1,
    "21,2,43": 1,
    "59,2,46": 1
  },
  "r2:potion-shop:enchanted-forest:small:04": {
    "13,2,14": 1,
    "25,2,14": 1,
    "32,2,15": 1,
    "34,2,34": 1,
    "40,2,36": 1,
    "8,2,38": 1,
    "10,2,43": 1
  }
};
export function getBuilderCSession43OrientationSuccessors(){return getBuilderCSession42Commerce().map(bp=>{const m=ALTERNATE_ANCHORS[bp.id];let n=0;const voxels=bp.voxels.map(v=>{const y=m[[v.x,v.y,v.z].join(',')];if(y===undefined)return v;if(v.kind!=='fixture'||v.orientation!==undefined)throw Error('predecessor mismatch');n++;return {...v,orientation:y}});if(n!==Object.keys(m).length)throw Error('missing anchor');return {...bp,voxels};});}
