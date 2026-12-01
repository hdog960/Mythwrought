// S52 distinct same-ID commercial bearing successors, no quota delta.
import {getHearthsSession49Commerce} from './session49-commerce.mjs';
export const S52_COMMERCIAL_SUPPORTS={
  "r2:magic-shop:mountain:small:02": [
    [
      15,
      28
    ],
    [
      34,
      35
    ],
    [
      34,
      12
    ],
    [
      33,
      37
    ],
    [
      11,
      25
    ]
  ],
  "r2:potion-shop:snow:small:04": [
    [
      36,
      34
    ],
    [
      19,
      30
    ],
    [
      13,
      11
    ],
    [
      30,
      12
    ],
    [
      39,
      33
    ],
    [
      33,
      32
    ]
  ]
};
export function getHearthsSession52CommercialBearing(){return getHearthsSession49Commerce().map(b=>({...b,voxels:[...b.voxels,...S52_COMMERCIAL_SUPPORTS[b.id].flatMap(([x,z])=>[2,3,4,5].map(y=>({x,y,z,kind:'wall',material:'pack2:013',architecturalRole:'grounded-commercial-bearing-pier'})))].sort((a,b)=>a.y-b.y||a.z-b.z||a.x-b.x)}));}
