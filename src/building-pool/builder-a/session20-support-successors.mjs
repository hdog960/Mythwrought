import {getBuilderASession19} from './session19-commerce.mjs';
import {reinforceDeck} from './session12-support-successors.mjs';
export function getBuilderASession20SupportSuccessors(){return getBuilderASession19().map(bp=>reinforceDeck(bp)).filter(r=>r.posts.length>0).map(r=>r.blueprint);}
