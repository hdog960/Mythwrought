import {getBuilderASession24} from './session24-commerce.mjs';
import {reinforceDeck} from './session12-support-successors.mjs';
export function getBuilderASession26SupportSuccessors(){return getBuilderASession24().map(bp=>reinforceDeck(bp)).filter(r=>r.posts.length>0).map(r=>r.blueprint);}
