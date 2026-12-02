import {getBuilderASession32} from './session32-commerce.mjs';
import {reinforceDeck} from './session12-support-successors.mjs';
export function getBuilderASession34SupportSuccessors(){return getBuilderASession32().filter(bp=>bp.category==='pet-shop').map(bp=>{const r=reinforceDeck(bp);if(r.posts.length!==1||r.posts[0].x!==13||r.posts[0].z!==14||r.afterBeyondTarget!==0)throw Error('S34 exact support reservation mismatch');return r.blueprint;});}
