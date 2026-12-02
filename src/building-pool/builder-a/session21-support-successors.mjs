import {getBuilderASession20} from './session20-commerce.mjs';
import {reinforceDeck} from './session12-support-successors.mjs';
export function getBuilderASession21SupportSuccessors(){return getBuilderASession20().map(bp=>reinforceDeck(bp)).filter(r=>r.posts.length>0).map(r=>r.blueprint);}
