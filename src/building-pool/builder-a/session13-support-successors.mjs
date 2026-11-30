import {getBuilderASession12} from './session12-commerce.mjs';
import {reinforceDeck} from './session12-support-successors.mjs';
export function getBuilderASession13SupportSuccessors(){return getBuilderASession12().map(bp=>reinforceDeck(bp)).filter(r=>r.posts.length>0).map(r=>r.blueprint);}
