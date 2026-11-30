import {getBuilderASession17} from './session17-commerce.mjs';
import {reinforceDeck} from './session12-support-successors.mjs';
export function getBuilderASession18SupportSuccessors(){return getBuilderASession17().map(bp=>reinforceDeck(bp)).filter(r=>r.posts.length>0).map(r=>r.blueprint);}
