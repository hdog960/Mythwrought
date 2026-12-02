import {getBuilderASession27} from './session27-commerce.mjs';
import {reinforceDeck} from './session12-support-successors.mjs';
export function getBuilderASession29SupportSuccessors(){return getBuilderASession27().map(bp=>reinforceDeck(bp)).filter(r=>r.posts.length>0).map(r=>r.blueprint);}
