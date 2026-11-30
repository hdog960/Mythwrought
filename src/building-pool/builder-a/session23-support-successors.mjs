import {getBuilderASession21} from './session21-commerce.mjs';
import {reinforceDeck} from './session12-support-successors.mjs';
export function getBuilderASession23SupportSuccessors(){return getBuilderASession21().map(bp=>reinforceDeck(bp)).filter(r=>r.posts.length>0).map(r=>r.blueprint);}
