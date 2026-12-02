import {getBuilderASession23} from './session23-commerce.mjs';
import {reinforceDeck} from './session12-support-successors.mjs';
export function getBuilderASession25SupportSuccessors(){return getBuilderASession23().map(bp=>reinforceDeck(bp)).filter(r=>r.posts.length>0).map(r=>r.blueprint);}
