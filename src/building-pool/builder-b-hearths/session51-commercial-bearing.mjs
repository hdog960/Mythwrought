// S51 distinct same-ID commercial bearing successors, no quota delta.
import {getHearthsSession48Commerce} from './session48-commerce.mjs';
export const S51_COMMERCIAL_SUPPORTS={
  "r2:magic-shop:desert:small:01": [
    [
      32,
      20
    ],
    [
      15,
      25
    ],
    [
      33,
      31
    ],
    [
      13,
      8
    ]
  ],
  "r2:potion-shop:temperate:small:02": [
    [
      36,
      27
    ],
    [
      20,
      33
    ],
    [
      28,
      10
    ],
    [
      38,
      27
    ],
    [
      34,
      26
    ]
  ]
};
export function getHearthsSession51CommercialBearing(){return getHearthsSession48Commerce().map(b=>({...b,voxels:[...b.voxels,...S51_COMMERCIAL_SUPPORTS[b.id].flatMap(([x,z])=>[2,3,4,5].map(y=>({x,y,z,kind:'wall',material:'pack2:013',architecturalRole:'grounded-commercial-bearing-pier'})))].sort((a,b)=>a.y-b.y||a.z-b.z||a.x-b.x)}));}
