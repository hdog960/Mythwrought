import assert from 'node:assert/strict';
// Per-run developer-only explicit stock native GPU policy; no machine or user profile settings.
export const materialNativeRendererArgs=Object.freeze(['--enable-webgl','--enable-gpu','--disable-crash-reporter']);
const software=/swiftshader|llvmpipe|softpipe|software|basic render|warp\b|unknown/i;
export function requireNativeMaterialRenderer(raw){
 assert(raw&&raw.existingScene&&raw.webgl2&&raw.debugExtension&&!raw.contextLost,'Actual existing stock scene WebGL2 native adapter unavailable');
 assert(typeof raw.renderer==='string'&&typeof raw.vendor==='string'&&raw.renderer&&raw.vendor&&!software.test(raw.renderer)&&!software.test(raw.vendor),'Software or unidentified renderer refused');
 assert(/Direct3D11|D3D11/i.test(raw.renderer)&&/NVIDIA|Intel|AMD|Radeon/i.test(raw.renderer),'Actual Windows D3D11 graphics adapter required; do not override browser blocklist');
 return Object.freeze({...raw,hardwareCandidate:true,authority:false});
}
export async function observeNativeMaterialRenderer(page){const raw=await page.evaluate(()=>{const c=document.querySelector('#scene'),gl=c?.getContext('webgl2'),info=gl?.getExtension('WEBGL_debug_renderer_info');return {existingScene:Boolean(c),webgl2:Boolean(gl),debugExtension:Boolean(info),contextLost:gl?.isContextLost()??true,renderer:info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):null,vendor:info?gl.getParameter(info.UNMASKED_VENDOR_WEBGL):null};});return requireNativeMaterialRenderer(raw);}
export function bindNativeMaterialRenderer(report,phase,point,raw){const checked=requireNativeMaterialRenderer(raw);assert(['warm','cold'].includes(phase)&&['boot','close'].includes(point));const list=report.nativeRenderer??=[];assert(!list.some(x=>x.phase===phase&&x.point===point),'Repeated renderer admission point');if(list.length)assert.deepEqual([checked.vendor,checked.renderer],[list[0].vendor,list[0].renderer],'Actual renderer changed between boot/close');list.push({phase,point,...checked});return checked;}
