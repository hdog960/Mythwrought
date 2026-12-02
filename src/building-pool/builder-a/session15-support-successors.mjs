import {getBuilderASession13} from './session13-commerce.mjs';
import {reinforceDeck} from './session12-support-successors.mjs';
export function getBuilderASession15SupportSuccessors(){return getBuilderASession13().map(bp=>reinforceDeck(bp)).filter(r=>r.posts.length>0).map(r=>r.blueprint);}
