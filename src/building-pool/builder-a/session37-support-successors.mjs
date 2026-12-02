import {getBuilderASession35} from './session35-commerce.mjs';
import {reinforceDeck} from './session12-support-successors.mjs';
export function getBuilderASession37SupportSuccessors(){const bp=getBuilderASession35().find(b=>b.id==='r2:pet-shop:enchanted-forest:medium:01');const r=reinforceDeck(bp);if(JSON.stringify(r.posts)!=='[{"x":16,"z":13,"roofElevation":6}]'||r.afterBeyondTarget!==0)throw Error('S37 support admission drift');return [r.blueprint];}
