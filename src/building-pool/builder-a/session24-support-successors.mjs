import {getBuilderASession22} from './session22-commerce.mjs';
import {reinforceDeck} from './session12-support-successors.mjs';
export function getBuilderASession24SupportSuccessors(){return getBuilderASession22().map(bp=>reinforceDeck(bp)).filter(r=>r.posts.length>0).map(r=>r.blueprint);}
