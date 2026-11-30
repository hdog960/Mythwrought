import {getBuilderASession28} from './session28-commerce.mjs';
import {reinforceDeck} from './session12-support-successors.mjs';
export function getBuilderASession30SupportSuccessors(){return getBuilderASession28().map(bp=>reinforceDeck(bp)).filter(r=>r.posts.length>0).map(r=>r.blueprint);}
