// Same-ID actual S38 alternate fixture orientation successors; original source retained.
import {getBuilderCSession34Commerce} from './session34-commerce.mjs';
import {getBuilderCSession35Commerce} from './session35-commerce.mjs';
export const ALTERNATE_ANCHORS={
  "r2:general-store:enchanted-forest:large:02": [
    "12,2,13",
    "32,2,13",
    "54,2,21",
    "64,2,23",
    "18,2,34",
    "33,2,43",
    "68,2,47",
    "15,2,60",
    "38,2,69",
    "50,2,70"
  ],
  "r2:magic-shop:desert:large:04": [
    "12,2,15",
    "50,2,17",
    "22,2,19",
    "63,2,20",
    "53,2,28",
    "39,2,54",
    "59,2,55",
    "12,2,57",
    "14,2,68",
    "47,2,70"
  ],
  "r2:pet-shop:temperate:large:01": [
    "12,2,12",
    "25,2,12",
    "48,2,12",
    "65,2,12",
    "58,2,43",
    "13,2,46",
    "30,2,46",
    "68,2,52",
    "19,2,65"
  ],
  "r2:magic-shop:mountain:large:05": [
    "10,2,16",
    "40,2,18",
    "18,2,21",
    "53,2,21",
    "76,2,27",
    "55,2,50",
    "25,2,53",
    "10,2,66",
    "49,2,66"
  ]
};
export function getBuilderCSession38OrientationSuccessors(){return [...getBuilderCSession34Commerce(),...getBuilderCSession35Commerce()].map(b=>{const ids=new Set(ALTERNATE_ANCHORS[b.id]);let n=0;const voxels=b.voxels.map(v=>{if(!ids.has([v.x,v.y,v.z].join(',')))return v;if(v.kind!=='fixture'||v.orientation!==undefined)throw Error('orientation predecessor mismatch');n++;return {...v,orientation:1}});if(n!==ids.size)throw Error('missing anchor');return {...b,voxels};});}
