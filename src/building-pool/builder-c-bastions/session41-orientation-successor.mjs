import {getBuilderCSession38Commerce} from './session38-commerce.mjs';
import {getBuilderCSession39Commerce} from './session39-commerce.mjs';
export const ALTERNATE_ANCHORS={
  "r2:bank:temperate:large:01": {
    "25,2,12": 1,
    "55,2,12": 1,
    "64,2,34": 1,
    "10,2,36": 1,
    "73,2,36": 1,
    "40,2,39": 1,
    "18,2,40": 1,
    "48,2,54": 1,
    "61,2,57": 1,
    "70,2,58": 1
  },
  "r2:bank:desert:medium:01": {
    "10,2,15": 1,
    "35,2,15": 1,
    "46,2,16": 1,
    "14,2,30": 1,
    "33,2,41": 1,
    "49,2,41": 1,
    "17,2,46": 1
  },
  "r2:bank:temperate:medium:02": {
    "28,2,13": 1,
    "8,2,17": 1,
    "33,2,17": 1,
    "15,2,18": 1,
    "47,2,27": 1,
    "52,2,31": 1,
    "20,2,42": 1,
    "27,2,46": 1
  },
  "r2:bank:enchanted-forest:large:02": {
    "37,2,16": 1,
    "49,2,19": 1,
    "12,2,24": 1,
    "20,2,32": 1,
    "32,2,40": 1,
    "42,2,40": 1,
    "55,2,49": 1,
    "65,2,50": 1,
    "16,2,55": 1,
    "39,2,56": 1,
    "30,2,57": 1
  }
};
export function getBuilderCSession41OrientationSuccessors(){return [...getBuilderCSession38Commerce(),...getBuilderCSession39Commerce()].map(b=>{const m=ALTERNATE_ANCHORS[b.id];let n=0;const voxels=b.voxels.map(v=>{const y=m[[v.x,v.y,v.z].join(',')];if(y===undefined)return v;if(v.kind!=='fixture'||v.orientation!==undefined)throw Error('predecessor mismatch');n++;return {...v,orientation:y}});if(n!==Object.keys(m).length)throw Error('missing anchor');return {...b,voxels};});}
