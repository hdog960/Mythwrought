import assert from'node:assert/strict';import{createHash}from'node:crypto';
const pin=b=>createHash('sha256').update(b).digest('hex'),pattern=/^export const GAME_RELEASE='([A-Za-z0-9._-]+)';$/m;
// Stage-cache generator changes this one literal to match the private worker release.
// Never accepts an arbitrary modified runtime source or missing actual private bytes.
export function verifyGeneratedMaterialReleaseSource(baseBytes,privateBytes,privateSha256){
 const base=Buffer.from(baseBytes),actual=Buffer.from(privateBytes);assert.equal(pin(actual),privateSha256,'Private release source bytes changed');
 const baseText=base.toString('utf8'),actualText=actual.toString('utf8'),old=baseText.match(pattern),next=actualText.match(pattern);assert(old&&next&&old[1]!==next[1],'Missing unique private release literal');
 assert.equal([...baseText.matchAll(/^export const GAME_RELEASE='([A-Za-z0-9._-]+)';$/gm)].length,1);assert.equal([...actualText.matchAll(/^export const GAME_RELEASE='([A-Za-z0-9._-]+)';$/gm)].length,1);
 assert.deepEqual(actual,Buffer.from(baseText.replace(pattern,`export const GAME_RELEASE='${next[1]}';`)),'Private stage changed bytes beyond generated release literal');return true;
}
