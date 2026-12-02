import {getBuilderCSession28Commerce} from './session28-commerce.mjs';
export const ALTERNATE_ANCHORS={
  "r2:market-square:enchanted-forest:large:02": {
    "10,2,17": 1,
    "23,2,17": 1,
    "55,2,17": 1,
    "74,2,18": 1,
    "56,2,63": 1,
    "75,2,64": 1,
    "13,2,66": 1,
    "24,2,68": 1
  },
  "r2:market-square:mountain:large:01": {
    "13,2,14": 1,
    "40,2,15": 1,
    "56,2,45": 1,
    "80,2,48": 1,
    "10,2,49": 1,
    "28,2,53": 1,
    "59,2,58": 1,
    "73,2,76": 1
  },
  "r2:theater:enchanted-forest:large:02": {
    "35,2,12": 1,
    "57,2,12": 1,
    "21,2,43": 1,
    "57,2,43": 1,
    "36,2,46": 1,
    "72,2,46": 1,
    "31,2,62": 1,
    "61,2,71": 1
  }
};
export function getBuilderCSession47EarlyOrientationSuccessors(){return getBuilderCSession28Commerce().map(bp=>{const m=ALTERNATE_ANCHORS[bp.id];let n=0;const voxels=bp.voxels.map(v=>{const y=m[[v.x,v.y,v.z].join(',')];if(y===undefined)return v;if(v.kind!=='fixture'||v.orientation!==undefined)throw Error('predecessor mismatch');n++;return {...v,orientation:y}});if(n!==Object.keys(m).length)throw Error('missing anchor');return {...bp,voxels};});}
