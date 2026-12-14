import { execFileSync } from 'node:child_process';
import { registerHooks } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const path='src/mobs/ecosystem-world-geometry.mjs';
const file=pathToFileURL(resolve(path)).href;
const source=execFileSync('git',['show','df063fa3feef5f6faa20186701865ef58c7cf4da:'+path],{encoding:'utf8'});
registerHooks({load(url, context, nextLoad){
  return url===file?{format:'module',source,shortCircuit:true}:nextLoad(url,context);
}});
