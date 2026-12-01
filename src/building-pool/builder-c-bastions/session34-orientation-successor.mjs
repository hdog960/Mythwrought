// Isolated source-only orientation successor. Does not register or replace original.
import {getBuilderCSession31Commerce} from './session31-commerce.mjs';
export const ORIENTATION_CHOICES=Object.freeze([
  {
    "id": "r2:general-store:desert:small:02",
    "at": [
      35,
      2,
      12
    ],
    "material": "pack4:059",
    "orientation": 1,
    "priorOrientation": 0,
    "boxes": 18
  },
  {
    "id": "r2:general-store:desert:small:02",
    "at": [
      43,
      2,
      14
    ],
    "material": "pack4:057",
    "orientation": 1,
    "priorOrientation": 0,
    "boxes": 26
  },
  {
    "id": "r2:general-store:desert:small:02",
    "at": [
      8,
      2,
      17
    ],
    "material": "pack5:086",
    "orientation": 1,
    "priorOrientation": 0,
    "boxes": 26
  },
  {
    "id": "r2:general-store:desert:small:02",
    "at": [
      8,
      2,
      25
    ],
    "material": "pack5:087",
    "orientation": 1,
    "priorOrientation": 0,
    "boxes": 26
  },
  {
    "id": "r2:general-store:desert:small:02",
    "at": [
      37,
      2,
      33
    ],
    "material": "pack4:057",
    "orientation": 1,
    "priorOrientation": 0,
    "boxes": 26
  },
  {
    "id": "r2:general-store:desert:small:02",
    "at": [
      26,
      2,
      36
    ],
    "material": "pack5:087",
    "orientation": 1,
    "priorOrientation": 0,
    "boxes": 26
  },
  {
    "id": "r2:pet-shop:mountain:small:03",
    "at": [
      9,
      2,
      11
    ],
    "material": "pack5:086",
    "orientation": 1,
    "priorOrientation": 0,
    "boxes": 26
  },
  {
    "id": "r2:pet-shop:mountain:small:03",
    "at": [
      20,
      2,
      12
    ],
    "material": "pack5:087",
    "orientation": 1,
    "priorOrientation": 0,
    "boxes": 26
  },
  {
    "id": "r2:pet-shop:mountain:small:03",
    "at": [
      9,
      2,
      31
    ],
    "material": "pack4:059",
    "orientation": 1,
    "priorOrientation": 0,
    "boxes": 18
  },
  {
    "id": "r2:pet-shop:mountain:small:03",
    "at": [
      24,
      2,
      31
    ],
    "material": "pack4:057",
    "orientation": 1,
    "priorOrientation": 0,
    "boxes": 26
  },
  {
    "id": "r2:pet-shop:mountain:small:03",
    "at": [
      14,
      2,
      39
    ],
    "material": "pack4:059",
    "orientation": 1,
    "priorOrientation": 0,
    "boxes": 18
  },
  {
    "id": "r2:pet-shop:mountain:small:03",
    "at": [
      41,
      2,
      40
    ],
    "material": "pack4:057",
    "orientation": 1,
    "priorOrientation": 0,
    "boxes": 26
  }
]);
export function getBuilderCSession34OrientationSuccessors(){return getBuilderCSession31Commerce().map(b=>({...b,voxels:b.voxels.map(v=>{const c=ORIENTATION_CHOICES.find(c=>c.id===b.id&&c.material===v.material&&c.at.join(',')===[v.x,v.y,v.z].join(','));return c?{...v,orientation:c.orientation}:v;})}));}
