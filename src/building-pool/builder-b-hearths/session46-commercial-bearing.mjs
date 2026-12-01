// Exclusive same-ID commercial bearing successor; no quota delta.
import {getHearthsSession45Commerce} from './session45-commerce.mjs';
export const COMMERCIAL_SUPPORTS={
  "r2:general-store:temperate:small:02": [
    [
      22,
      9
    ],
    [
      23,
      26
    ],
    [
      9,
      12
    ]
  ],
  "r2:general-store:snow:small:04": [
    [
      12,
      7
    ],
    [
      30,
      11
    ],
    [
      34,
      27
    ]
  ],
  "r2:pet-shop:temperate:small:02": [
    [
      33,
      22
    ],
    [
      16,
      31
    ],
    [
      24,
      5
    ]
  ]
};
export function getHearthsSession46CommercialBearing(){return getHearthsSession45Commerce().map(b=>({...b,voxels:[...b.voxels,...COMMERCIAL_SUPPORTS[b.id].flatMap(([x,z])=>[2,3,4,5].map(y=>({x,y,z,kind:'wall',material:'pack2:013',architecturalRole:'grounded-commercial-bearing-pier'})))].sort((a,b)=>a.y-b.y||a.z-b.z||a.x-b.x)}));}
