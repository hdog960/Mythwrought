import {getBuilderASession16} from './session16-commerce.mjs';
import {canonicalCommerceUses} from './session16-canonical-uses.mjs';
import {reinforceDeck} from './session12-support-successors.mjs';
export function getBuilderASession17SupportSuccessors(){return getBuilderASession16().map(canonicalCommerceUses).map(bp=>reinforceDeck(bp)).filter(r=>r.posts.length>0).map(r=>r.blueprint);}
