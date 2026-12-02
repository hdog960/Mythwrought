// Isolated source-only orientation successors; original sources retained.
import {getBuilderCSession32Commerce} from './session32-commerce.mjs';
import {getBuilderCSession33Commerce} from './session33-commerce.mjs';
export const ORIENTATION_CHOICES=Object.freeze([
  {
    "id": "r2:general-store:snow:medium:04",
    "at": [
      27,
      2,
      13
    ],
    "material": "pack5:086",
    "orientation": 1,
    "priorOrientation": 0,
    "boxes": 26
  },
  {
    "id": "r2:general-store:snow:medium:04",
    "at": [
      53,
      2,
      16
    ],
    "material": "pack4:057",
    "orientation": 1,
    "priorOrientation": 0,
    "boxes": 26
  },
  {
    "id": "r2:general-store:snow:medium:04",
    "at": [
      10,
      2,
      17
    ],
    "material": "pack4:059",
    "orientation": 1,
    "priorOrientation": 0,
    "boxes": 18
  },
  {
    "id": "r2:general-store:snow:medium:04",
    "at": [
      36,
      2,
      17
    ],
    "material": "pack5:087",
    "orientation": 1,
    "priorOrientation": 0,
    "boxes": 26
  },
  {
    "id": "r2:general-store:snow:medium:04",
    "at": [
      43,
      2,
      43
    ],
    "material": "pack4:057",
    "orientation": 1,
    "priorOrientation": 0,
    "boxes": 26
  },
  {
    "id": "r2:general-store:snow:medium:04",
    "at": [
      19,
      2,
      47
    ],
    "material": "pack5:087",
    "orientation": 1,
    "priorOrientation": 0,
    "boxes": 26
  },
  {
    "id": "r2:general-store:snow:medium:04",
    "at": [
      24,
      2,
      57
    ],
    "material": "pack4:057",
    "orientation": 1,
    "priorOrientation": 0,
    "boxes": 26
  },
  {
    "id": "r2:general-store:snow:medium:04",
    "at": [
      42,
      2,
      57
    ],
    "material": "pack4:059",
    "orientation": 1,
    "priorOrientation": 0,
    "boxes": 18
  },
  {
    "id": "r2:magic-shop:temperate:small:03",
    "at": [
      10,
      2,
      9
    ],
    "material": "pack5:086",
    "orientation": 1,
    "priorOrientation": 0,
    "boxes": 26
  },
  {
    "id": "r2:magic-shop:temperate:small:03",
    "at": [
      22,
      2,
      10
    ],
    "material": "pack5:087",
    "orientation": 1,
    "priorOrientation": 0,
    "boxes": 26
  },
  {
    "id": "r2:magic-shop:temperate:small:03",
    "at": [
      41,
      2,
      28
    ],
    "material": "pack5:087",
    "orientation": 1,
    "priorOrientation": 0,
    "boxes": 26
  },
  {
    "id": "r2:magic-shop:temperate:small:03",
    "at": [
      12,
      2,
      36
    ],
    "material": "pack4:059",
    "orientation": 1,
    "priorOrientation": 0,
    "boxes": 18
  },
  {
    "id": "r2:magic-shop:temperate:small:03",
    "at": [
      22,
      2,
      38
    ],
    "material": "pack4:057",
    "orientation": 1,
    "priorOrientation": 0,
    "boxes": 26
  },
  {
    "id": "r2:general-store:enchanted-forest:small:04",
    "at": [
      10,
      2,
      10
    ],
    "material": "pack5:086",
    "orientation": 1,
    "priorOrientation": 0,
    "boxes": 26
  },
  {
    "id": "r2:general-store:enchanted-forest:small:04",
    "at": [
      19,
      2,
      11
    ],
    "material": "pack5:087",
    "orientation": 1,
    "priorOrientation": 0,
    "boxes": 26
  },
  {
    "id": "r2:general-store:enchanted-forest:small:04",
    "at": [
      38,
      2,
      26
    ],
    "material": "pack4:057",
    "orientation": 1,
    "priorOrientation": 0,
    "boxes": 26
  },
  {
    "id": "r2:general-store:enchanted-forest:small:04",
    "at": [
      10,
      2,
      29
    ],
    "material": "pack4:059",
    "orientation": 1,
    "priorOrientation": 0,
    "boxes": 18
  },
  {
    "id": "r2:general-store:enchanted-forest:small:04",
    "at": [
      13,
      2,
      38
    ],
    "material": "pack4:057",
    "orientation": 1,
    "priorOrientation": 0,
    "boxes": 26
  },
  {
    "id": "r2:general-store:enchanted-forest:small:04",
    "at": [
      26,
      2,
      38
    ],
    "material": "pack5:087",
    "orientation": 1,
    "priorOrientation": 0,
    "boxes": 26
  },
  {
    "id": "r2:pet-shop:desert:small:02",
    "at": [
      12,
      2,
      9
    ],
    "material": "pack5:086",
    "orientation": 1,
    "priorOrientation": 0,
    "boxes": 26
  },
  {
    "id": "r2:pet-shop:desert:small:02",
    "at": [
      30,
      2,
      10
    ],
    "material": "pack5:087",
    "orientation": 1,
    "priorOrientation": 0,
    "boxes": 26
  },
  {
    "id": "r2:pet-shop:desert:small:02",
    "at": [
      9,
      2,
      22
    ],
    "material": "pack4:059",
    "orientation": 1,
    "priorOrientation": 0,
    "boxes": 18
  },
  {
    "id": "r2:pet-shop:desert:small:02",
    "at": [
      24,
      2,
      28
    ],
    "material": "pack4:057",
    "orientation": 1,
    "priorOrientation": 0,
    "boxes": 26
  },
  {
    "id": "r2:pet-shop:desert:small:02",
    "at": [
      38,
      2,
      35
    ],
    "material": "pack4:057",
    "orientation": 1,
    "priorOrientation": 0,
    "boxes": 26
  },
  {
    "id": "r2:pet-shop:desert:small:02",
    "at": [
      21,
      2,
      37
    ],
    "material": "pack4:059",
    "orientation": 1,
    "priorOrientation": 0,
    "boxes": 18
  }
]);
export function getBuilderCSession36OrientationSuccessors(){return [...getBuilderCSession32Commerce(),...getBuilderCSession33Commerce()].map(b=>({...b,voxels:b.voxels.map(v=>{const c=ORIENTATION_CHOICES.find(c=>c.id===b.id&&c.material===v.material&&c.at.join(',')===[v.x,v.y,v.z].join(','));return c?{...v,orientation:c.orientation}:v;})}));}
