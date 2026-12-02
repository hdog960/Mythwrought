import {getBuilderCSession46Commerce} from '../builder-c-bastions/session46-commerce.mjs';
export const ALTERNATE_ANCHORS={
  "r2:magic-shop:mountain:medium:02": {
    "16,2,12": 1,
    "29,2,12": 1,
    "19,2,17": 1,
    "62,2,30": 1,
    "27,2,35": 1,
    "39,2,37": 1,
    "6,2,40": 1,
    "63,2,43": 1,
    "8,2,50": 1
  },
  "r2:potion-shop:snow:medium:04": {
    "36,2,13": 1,
    "63,2,16": 1,
    "43,2,18": 1,
    "10,2,19": 1,
    "66,2,21": 1,
    "35,2,30": 1,
    "15,2,31": 1,
    "27,2,55": 1,
    "53,2,56": 1
  }
};
export function getBuilder5Session03Alternates(){return getBuilderCSession46Commerce().map(bp=>{const a=ALTERNATE_ANCHORS[bp.id];if(!a)throw Error('unowned identity');let n=0;const voxels=bp.voxels.map(v=>{const y=a[[v.x,v.y,v.z].join(',')];if(y===undefined)return v;if(v.kind!=='fixture'||v.orientation!==undefined)throw Error('source drift');n++;return {...v,orientation:y};});if(n!==Object.keys(a).length)throw Error('missing anchor');return {...bp,voxels};});}
