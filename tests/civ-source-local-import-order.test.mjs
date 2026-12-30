import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
const mountain=new URL('../src/manual-biomes/mountain-v8-new-world-admission.mjs',import.meta.url).href;
const pack2=new URL('../src/pack2-integration.mjs',import.meta.url).href;
const main=new URL('../src/main.mjs',import.meta.url).href;
const run=code=>execFileSync(process.execPath,['--input-type=module','--eval',code],{encoding:'utf8',timeout:60000});
for(const [name,order]of [['admission first',[mountain,pack2]],['Pack 2 first',[pack2,mountain]]]){
 test('source-local receiver imports authentic stock '+name+' without a cycle',()=>{
  const output=run('for (const url of '+JSON.stringify(order)+') await import(url);const x=await import('+JSON.stringify(pack2)+');if(x.PACK2_LIVE_IDS.length!==18)throw Error("Stock Pack 2 roster changed");console.log("stock ready")');
  assert.match(output,/stock ready/);
 });
}
test('complete stock application dependency evaluation reaches only the browser DOM boundary in Node',()=>{
 const output=run('let expected=false;try{await import('+JSON.stringify(main)+')}catch(e){if(!(e instanceof ReferenceError)||!/^(document|window|localStorage|navigator) is not defined$/.test(e.message))throw e;expected=true;}if(!expected)throw Error("No browser-only boundary");const x=await import('+JSON.stringify(pack2)+');if(x.PACK2_LIVE_IDS.length!==18)throw Error("Stock Pack 2 roster changed");console.log("browser boundary")');
 assert.match(output,/browser boundary/);
});
