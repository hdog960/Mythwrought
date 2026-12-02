import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import {resolve,relative} from 'node:path';
const root=resolve('.'),browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const page=await browser.newPage();await page.route('https://uni-runtime.invalid/**',async route=>{
  const path=new URL(route.request().url()).pathname;
  if(path==='/'){await route.fulfill({contentType:'text/html',body:'<!doctype html><html><body></body></html>'});return;}
  const target=resolve(root,'.'+path),rel=relative(root,target);
  if(rel.startsWith('..')||!(rel.startsWith('src/')||rel.startsWith('aw-source/src/')||rel==='tests/age-of-unification-s110-runtime.browser.mjs')||!target.endsWith('.mjs')){await route.abort();return;}
  try{await route.fulfill({contentType:'text/javascript',body:await readFile(target,'utf8')});}catch{await route.abort();}
 });await page.goto('https://uni-runtime.invalid/');
 const result=await page.evaluate(async()=>{const m=await import('/tests/age-of-unification-s110-runtime.browser.mjs');return m.results;});
 console.log('S110 direct browser-owned runtime',JSON.stringify(result));
}finally{await browser.close();}
