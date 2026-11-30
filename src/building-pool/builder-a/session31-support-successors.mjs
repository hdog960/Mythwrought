import {getBuilderASession29} from './session29-commerce.mjs';
import {reinforceDeck} from './session12-support-successors.mjs';
export function getBuilderASession31SupportSuccessors(){return getBuilderASession29().map(bp=>reinforceDeck(bp)).filter(r=>r.posts.length>0).map(r=>r.blueprint);}
