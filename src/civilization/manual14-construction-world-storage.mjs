import { decodeManual14ExpandedDocument, readManual14ConstructionFence } from '../builder-assets/manual14-expanded-documents.mjs';
import { manual14ExpandedKeys } from '../builder-assets/manual14-expanded-store.mjs';

/** A verified current build can view the embedded old terrain descriptor.
 * Older builds see the actual fence. Only the expanded owner can write it
 * or the two construction images.
 */
export function openManual14ConstructionWorldStorage(storage,{
  seed,generator,constructionFence,manual14,hasWriteAuthority,
}){
  const scope={seed,generator},keys=manual14ExpandedKeys(seed);
  const fence=readManual14ConstructionFence(constructionFence,scope);
  if(!fence||typeof storage?.getItem!=='function'||
     (hasWriteAuthority!==undefined&&typeof hasWriteAuthority!=='function'))
    throw Error('Expanded Manual 1/4 world requires its verified construction fence');
  const currentPair=typeof manual14==='function'?manual14:()=>manual14;
  const reserved=new Set(Object.values(keys));
  function verify(){
    const pair=currentPair();
    if(!Array.isArray(pair)||pair.length!==2||storage.getItem(keys.fence)!==constructionFence||
       storage.getItem(keys.primary)!==pair[0]||storage.getItem(keys.previousGood)!==pair[1])
      throw Error('Expanded Manual 1/4 world changed. Reopen before using its terrain.');
    return pair;
  }
  const pair=verify();
  const [primary,previous]=pair.map(raw=>decodeManual14ExpandedDocument(raw,scope));
  if(pair[0]!==pair[1]&&primary.revision!==previous.revision+1)
    throw Error('Expanded Manual 1/4 world has an inconsistent previous-good generation');
  function verifyWrite(key){
    if(reserved.has(key)||hasWriteAuthority?.()!==true)
      throw Error('The verified world port does not own this save write');
    verify();
  }
  return Object.freeze({
    get length(){return storage.length;},
    key:index=>storage.key?.(index)??null,
    getItem(key){
      if(key!==keys.fence)return storage.getItem(key);
      verify();
      return fence.legacyAuthoredTerrain;
    },
    setItem(key,raw){verifyWrite(key);storage.setItem(key,raw);},
    removeItem(key){verifyWrite(key);storage.removeItem(key);},
  });
}
