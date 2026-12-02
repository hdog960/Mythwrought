// S49 distinct same-ID commercial bearing successors, no quota delta.
import {getHearthsSession47Commerce} from './session47-commerce.mjs';
export const S49_COMMERCIAL_SUPPORTS={
  "r2:general-store:enchanted-forest:small:03": [
    [
      34,
      23
    ],
    [
      26,
      8
    ],
    [
      15,
      30
    ],
    [
      11,
      16
    ]
  ],
  "r2:pet-shop:mountain:small:02": [
    [
      17,
      27
    ],
    [
      36,
      21
    ],
    [
      32,
      5
    ],
    [
      22,
      23
    ]
  ]
};
export function getHearthsSession49CommercialBearing(){return getHearthsSession47Commerce().map(b=>({...b,voxels:[...b.voxels,...S49_COMMERCIAL_SUPPORTS[b.id].flatMap(([x,z])=>[2,3,4,5].map(y=>({x,y,z,kind:'wall',material:'pack2:013',architecturalRole:'grounded-commercial-bearing-pier'})))].sort((a,b)=>a.y-b.y||a.z-b.z||a.x-b.x)}));}
