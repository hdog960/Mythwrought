import {getBuilderASession14} from './session14-commerce.mjs';
import {reinforceDeck} from './session12-support-successors.mjs';
export function getBuilderASession16SupportSuccessors(){return getBuilderASession14().map(bp=>reinforceDeck(bp)).filter(r=>r.posts.length>0).map(r=>r.blueprint);}
