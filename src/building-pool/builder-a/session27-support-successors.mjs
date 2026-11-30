import {getBuilderASession25} from './session25-commerce.mjs';
import {reinforceDeck} from './session12-support-successors.mjs';
export function getBuilderASession27SupportSuccessors(){return getBuilderASession25().map(bp=>reinforceDeck(bp)).filter(r=>r.posts.length>0).map(r=>r.blueprint);}
