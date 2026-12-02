import {getBuilderASession26} from './session26-commerce.mjs';
import {reinforceDeck} from './session12-support-successors.mjs';
export function getBuilderASession28SupportSuccessors(){return getBuilderASession26().map(bp=>reinforceDeck(bp)).filter(r=>r.posts.length>0).map(r=>r.blueprint);}
