import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
export async function openS103Gpu(){
 const browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const page=await browser.newPage();await page.goto('about:blank');
 const source=await readFile(new URL('../src/age-of-integration/aw-section-gpu-probe.mjs',import.meta.url),'utf8');
 await page.evaluate(async source=>{const url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));try{const m=await import(url),c=document.createElement('canvas');c.width=c.height=8;const gl=c.getContext('webgl2',{antialias:false,alpha:true,premultipliedAlpha:false,depth:true,preserveDrawingBuffer:true});if(!gl)throw Error('WebGL2 unavailable');window.probe=m.createSectionGpuProbe(gl);}finally{URL.revokeObjectURL(url);}},source);
 return {async batch(mesh,views){return page.evaluate(({mesh,views})=>{window.probe.upload(new Float32Array(mesh));return views.map(v=>window.probe.draw(v));},{mesh:Array.from(mesh),views});},stats:()=>page.evaluate(()=>window.probe.stats()),async close(){try{await page.evaluate(()=>window.probe.close());}finally{await browser.close();}}};
}
export const decode=(bytes,i,range)=>({id:bytes[4*i]*256+bytes[4*i+1],depth:(bytes[4*i+2]*256+bytes[4*i+3])*range/65535});
