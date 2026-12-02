// Builder 3 S02 same-ID fixed grounded-pier successors. No quota delta.
import {getHearthsSession51Commerce} from '../builder-b-hearths/session51-commerce.mjs';
import {getHearthsSession52Commerce} from '../builder-b-hearths/session52-commerce.mjs';
export const S02_SUPPORTS={
  "r2:bakery:temperate:small:02": [
    [
      14,
      9
    ],
    [
      30,
      21
    ],
    [
      17,
      19
    ],
    [
      32,
      32
    ]
  ],
  "r2:bakery:snow:small:04": [
    [
      14,
      20
    ],
    [
      31,
      18
    ],
    [
      14,
      31
    ]
  ],
  "r2:potion-shop:mountain:small:02": [
    [
      13,
      12
    ],
    [
      24,
      26
    ]
  ]
};
export function getBuilder3S02BearingOriginals(){return [...getHearthsSession51Commerce(),...getHearthsSession52Commerce().filter(b=>b.id==='r2:potion-shop:mountain:small:02')];}
export function getBuilder3S02BearingSuccessors(){return getBuilder3S02BearingOriginals().map(b=>{const v=new Set(b.voxels.map(v=>[v.x,v.y,v.z].join(',')));const added=S02_SUPPORTS[b.id].flatMap(([x,z])=>[2,3,4,5].map(y=>({x,y,z,kind:'wall',material:'pack2:013',architecturalRole:'grounded-commercial-bearing-pier'})));for(const p of added){const k=[p.x,p.y,p.z].join(',');if(v.has(k))throw Error('occupied pier '+k);v.add(k);}return {...b,voxels:[...b.voxels,...added].sort((a,b)=>a.y-b.y||a.z-b.z||a.x-b.x)};});}
