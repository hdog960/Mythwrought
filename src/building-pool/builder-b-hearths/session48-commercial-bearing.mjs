// S48 distinct same-ID commercial bearing successors, no quota delta.
import {getHearthsSession46Commerce} from './session46-commerce.mjs';
export const S48_COMMERCIAL_SUPPORTS={
  "r2:general-store:mountain:small:02": [
    [
      30,
      32
    ],
    [
      24,
      18
    ],
    [
      9,
      21
    ]
  ],
  "r2:pet-shop:desert:small:01": [
    [
      29,
      14
    ],
    [
      12,
      9
    ],
    [
      24,
      31
    ],
    [
      11,
      23
    ]
  ],
  "r2:magic-shop:enchanted-forest:small:03": [
    [
      32,
      26
    ],
    [
      17,
      33
    ],
    [
      11,
      11
    ],
    [
      31,
      26
    ]
  ]
};
export function getHearthsSession48CommercialBearing(){return getHearthsSession46Commerce().map(b=>({...b,voxels:[...b.voxels,...S48_COMMERCIAL_SUPPORTS[b.id].flatMap(([x,z])=>[2,3,4,5].map(y=>({x,y,z,kind:'wall',material:'pack2:013',architecturalRole:'grounded-commercial-bearing-pier'})))].sort((a,b)=>a.y-b.y||a.z-b.z||a.x-b.x)}));}
