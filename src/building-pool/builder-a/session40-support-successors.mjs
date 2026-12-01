import {getBuilderASession38} from './session38-commerce.mjs';
import {reinforceDeck} from './session12-support-successors.mjs';
export function getBuilderASession40SupportSuccessors(){
 const bp=getBuilderASession38().find(b=>b.id==='r2:magic-shop:enchanted-forest:medium:05'),r=reinforceDeck(bp);
 if(JSON.stringify(r.posts)!=='[{"x":20,"z":17,"roofElevation":6},{"x":16,"z":14,"roofElevation":6},{"x":37,"z":37,"roofElevation":6}]'||r.afterBeyondTarget!==0)throw Error('S40 support parent drift');
 return [r.blueprint];
}
