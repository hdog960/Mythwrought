// Read-only Chromium probe. All requests are fulfilled from local modules, with no game installation.
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
export async function run(game,items){
 const {chromium}=createRequire(import.meta.url)('playwright');
 const main=readFileSync(resolve(game,'src/main.mjs'),'utf8');
 const sha=s=>createHash('sha256').update(s).digest('hex');
 assert.equal(sha(main),'bff8602e8ee333f0c571bb27cd466418da272aa1349c2c37ed4a34a5ddbcd897');
 const imports=main.split('\n').filter(line=>/^import .*from '\.\/(storybook-materials|veilreach\/native-volume-material-art|builder-assets\/(manual-pack1-compact|pack3-roof-compaction)|nonblock\/candidate-scene)\.mjs';$/.test(line));
 assert.equal(imports.length,5);
 const source=main.slice(main.indexOf('  const VS=withCompactPack3RoofVertex('),main.indexOf('  let program,skyProgram,atPos,'));
 assert(source.includes('const FS=withCompactPack3RoofSampling('));
 const shader=imports.join('\n')+'\nconst alphaPreview=true;\n'+source+'\nexport {VS,FS,uploadCompactPack1Atlas};';
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium',headless:true,
   args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 try {
  const page=await browser.newPage();
  await page.route('**/*',route=>{
   const {origin,pathname}=new URL(route.request().url());
   if(origin!=='http://127.0.0.1:8717')return route.abort();
   if(pathname==='/')return route.fulfill({contentType:'text/html',body:'<canvas width="256" height="256"></canvas>'});
   if(pathname==='/src/roof-shaders.mjs')return route.fulfill({contentType:'text/javascript',body:shader});
   if(!/^\/src\/[A-Za-z0-9_/-]+\.mjs$/.test(pathname))return route.abort();
   return route.fulfill({contentType:'text/javascript',path:resolve(game,pathname.slice(1))});
  });
  await page.goto('http://127.0.0.1:8717/');
  const data=items.map(({key,styledOpaque:s})=>({key,packet:Object.fromEntries(Object.entries(s).map(([k,v])=>[k,
    ArrayBuffer.isView(v)?Buffer.from(v.buffer,v.byteOffset,v.byteLength).toString('base64'):v]))}));
  const rows=await page.evaluate(async inputs=>{
   const {VS,FS,uploadCompactPack1Atlas}=await import('/src/roof-shaders.mjs');
   const {indexedTerrainStyleVertex,uploadIndexedTerrainStyle,drawIndexedTerrainStyle,deleteIndexedTerrainStyle}=await import('/src/indexed-terrain-style-gpu.mjs');
   const gl=document.querySelector('canvas').getContext('webgl2',{antialias:false,alpha:true,preserveDrawingBuffer:true});
   const check=stage=>{const err=gl.getError();if(err||gl.isContextLost())throw Error(stage+' GL '+err)};
   const program=gl.createProgram();
   function add(type,text){
     const shader=gl.createShader(type);gl.shaderSource(shader,text);gl.compileShader(shader);
     if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
     gl.attachShader(program,shader);
   }
   add(gl.VERTEX_SHADER,indexedTerrainStyleVertex(VS));add(gl.FRAGMENT_SHADER,FS);gl.linkProgram(program);
   if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
   gl.useProgram(program);
   const loc=n=>gl.getUniformLocation(program,n);
   const attributes={atPos:gl.getAttribLocation(program,'aPos'),atStyle:gl.getAttribLocation(program,'aStyle')};
   uploadCompactPack1Atlas(gl);
   gl.uniform1i(loc('uCompactPack1Samples'),0);gl.uniform1i(loc('uTerrainStyles'),1);
   gl.uniform3f(loc('uForward'),0,-1,0);gl.uniform3f(loc('uRight'),1,0,0);gl.uniform3f(loc('uUp'),0,0,-1);
   gl.uniform3f(loc('uSkyLight'),1,1,1);gl.uniform3f(loc('uFog'),.5,.6,.8);
   gl.uniform1f(loc('uAspect'),1);gl.uniform1f(loc('uTan'),Math.tan(72*Math.PI/360));gl.uniform1f(loc('uArtQuality'),1);
   gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);check('setup');
   const rows=[];
   for(const {key,packet:s} of inputs) {
     for(const name of ['positions','indices','styleIds','texels']){
       const type=['indices','styleIds'].includes(name)?Uint16Array:Float32Array;
       s[name]=new type(Uint8Array.from(atob(s[name]),c=>c.charCodeAt(0)).buffer);
     }
     const [cx,cz]=key.slice(4).split(',').map(Number);
     gl.uniform3f(loc('uEye'),cx*16+8,55,cz*16+8);
     const rounds=[];
     for(let i=0;i<2;i++){
       gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
       const part=uploadIndexedTerrainStyle(gl,s,attributes);
       gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,part.texture);
       drawIndexedTerrainStyle(gl,part);check('draw');
       const pixels=new Uint8Array(256*256*4);
       gl.readPixels(0,0,256,256,gl.RGBA,gl.UNSIGNED_BYTE,pixels);check('read');
       const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',pixels)),b=>b.toString(16).padStart(2,'0')).join('');
       let nonzero=0;for(let j=3;j<pixels.length;j+=4)if(pixels[j])nonzero++;
       rounds.push({resident:part.bytes,indices:part.indexCount,coveredPixels:nonzero,rgbaSha256:digest});
       deleteIndexedTerrainStyle(gl,part);check('delete');
     }
     rows.push({key,rounds});
   }
   return rows;
  },data);
  assert.equal(rows.length,items.length);
  rows.forEach(({rounds:[one,two]},i)=>{
    assert.deepEqual(one,two);assert(one.coveredPixels>0);
    assert.equal(one.resident,items[i].styledOpaque.geometryBytes);
    assert.equal(one.indices,items[i].indices.length);
  });
  return {browser:browser.version(),backend:'WebGL2 / SwiftShader',shaderBlockSha256:sha(source),viewport:[256,256],rows};
 }finally{await browser.close();}
}
