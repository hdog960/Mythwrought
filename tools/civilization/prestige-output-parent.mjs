import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
/** Opt-in exact output target for stock runners whose mkdir is intentionally non-recursive.
 * No output/profile allocation; verify the already-existing private parent before dispatch. */
export function checkPrestigeOutputTarget(target){
 assert(target&&typeof target.path==='string'&&path.isAbsolute(target.path)&&Number.isSafeInteger(target.argumentIndex)&&target.argumentIndex>=0,'Exact absolute runner output target required');
 const absolute=path.resolve(target.path),parent=path.dirname(absolute);assert(absolute!==parent,'Output cannot be a filesystem root');
 assert(fs.existsSync(parent)&&fs.statSync(parent).isDirectory(),'Create the exact private output parent before dispatch: '+parent);
 assert(!fs.existsSync(absolute),'Fresh runner output must not already exist: '+absolute);
 const canonicalParent=fs.realpathSync.native(parent);assert.equal(path.resolve(canonicalParent).toLowerCase(),path.resolve(parent).toLowerCase(),'Runner output parent must be the exact resolved private directory');
 return {path:absolute,parent,argumentIndex:target.argumentIndex};
}
