import fs from 'node:fs';import assert from 'node:assert/strict';
export function exactNativeManual14BankKind(staged,scope){
 assert(staged&&Number.isSafeInteger(scope?.seed)&&typeof scope.generator==='string'&&Array.isArray(staged.manual14)&&staged.manual14.length===2&&typeof staged.manual14[0]==='string');const primary=JSON.parse(staged.manual14[0]),previous=staged.manual14[1]===null?null:JSON.parse(staged.manual14[1]);
 if(!Object.hasOwn(staged,'constructionFence')){for(const p of [primary,previous].filter(Boolean))assert(p.seed===scope.seed&&Array.isArray(p.entries)&&!Object.hasOwn(p,'state')&&p.entries.every(x=>Array.isArray(x.at)&&x.at.length===3&&x.at.every(Number.isSafeInteger)&&typeof x.asset==='string'&&Number.isInteger(x.numericId)&&Number.isInteger(x.orientation)),'Invalid compact manual14 bank');return 'compact';}
 assert(Array.isArray(staged.constructionFence)&&typeof staged.constructionFence[0]==='string'&&staged.constructionFence[0].startsWith('mythwrought.manual14.construction-fence.v2:')&&previous&&typeof staged.manual14[1]==='string','Invalid expanded fence');
 for(const p of [primary,previous])assert(Object.hasOwn(p,'state')&&Object.hasOwn(p,'checksum')&&!Object.hasOwn(p,'entries'),'Mixed or unsupported expanded bank');
 return 'expanded';
}
