import {getBuilderASession15} from './session15-commerce.mjs';
import {getBuilderASession16} from './session16-commerce.mjs';

// Same-ID semantic schema successors. The source buildings, voxel arrays,
// openings, routes and circulation are unchanged. Labels identify intended
// uses, not runtime vendor operation, economic functionality or locked security.
const LABELS=Object.freeze({
  'r2:market-square:snow:small:03':{'East sheltered trading hall':['square','vendor-stalls']},
  'r2:market-square:mountain:medium:04':{'High ore exchange':['square','vendor-stalls']},
  'r2:jeweler:enchanted-forest:medium:01':{'Long west jewel showroom':['jewelry-display'],'South cutting workshop':['secure-workroom']}
});
export function canonicalCommerceUses(bp){
  const labels=LABELS[bp.id];
  if(!labels)return bp;
  for(const name of Object.keys(labels))if(!bp.rooms.some(r=>r.name===name))throw Error('Missing semantic successor room '+name);
  const rooms=bp.rooms.map(room=>labels[room.name]?{...room,uses:[...new Set([...room.uses,...labels[room.name]])]}:room);
  return {...bp,rooms,features:[...new Set([...bp.features,...rooms.flatMap(r=>r.uses)])],
    canonicalUseSuccessor:{sameId:bp.id,quotaDelta:0,physicalGeometryChanged:false,runtimeSecurityQualified:false}};
}
export function getBuilderASession16CanonicalUses(){return [...getBuilderASession15(),...getBuilderASession16()].map(canonicalCommerceUses);}
