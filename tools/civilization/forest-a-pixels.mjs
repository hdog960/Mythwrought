// The decoder alone establishes image integrity, never live provenance or scene approval.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {inflateSync} from 'node:zlib';
import {verifyScreenshotPng} from '../../tests/block-packs/pack-1/png-proof.mjs';

const width=596,height=459;
const oldWideScene='83d621220a89d9201942660bc1e1ed32db06d6edb832ef3276856320840096a5';
const sha=b=>createHash('sha256').update(b).digest('hex');

function paeth(a,b,c){
  const pa=Math.abs(b-c),pb=Math.abs(a-c),pc=Math.abs(a+b-2*c);
  return pa<=pb&&pa<=pc?a:pb<=pc?b:c;
}

function decode(png){
  // Require stock dimensions before inflation. The stock proof checks all
  // chunk CRCs, signature, unique IHDR, payload length, filters and final IEND.
  assert(Buffer.isBuffer(png) && png.length>=60 && png.length<=2*width*height*4,'Invalid Forest PNG extent');
  assert(png.readUInt32BE(16)===width && png.readUInt32BE(20)===height,'Expected exact 596x459 canvas');
  const info=verifyScreenshotPng(png,{width,minHeight:height});
  const parts=[],metadata=new Set();
  for(let i=8;i<png.length;){
    const size=png.readUInt32BE(i),type=png.toString('latin1',i+4,i+8),p=i+8;
    if(type==='IDAT'){
      assert(size>0,'Empty IDAT');
      parts.push(png.subarray(p,p+size));
    }else if(type==='sRGB'||type==='pHYs'){
      assert(!parts.length && !metadata.has(type),'Nonconsecutive image data or repeated metadata');
      if(type==='sRGB')assert(size===1 && png[p]<=3);
      else assert(size===9 && png[p+8]<=1 && png.readUInt32BE(p)>0 && png.readUInt32BE(p)===png.readUInt32BE(p+4));
      metadata.add(type);
    }else assert((type==='IHDR'&&i===8)||(type==='IEND'&&i+12===png.length),'Unexpected PNG chunk');
    i+=size+12;
  }
  const channels=png[25]===2?3:4,stride=channels*width;
  const data=Buffer.concat(parts);
  const {buffer:raw,engine}=inflateSync(data,{info:true,maxOutputLength:(stride+1)*height});
  assert.equal(engine.bytesWritten,data.length,'Trailing compressed payload');
  const rgb=Buffer.alloc(width*height*3);
  let out=0;
  for(let y=0;y<height;y++){
    const base=y*(stride+1),filter=raw[base];
    for(let i=0;i<stride;i++){
      const pos=base+i+1,above=pos-stride-1;
      const left=i>=channels?raw[pos-channels]:0,up=y?raw[above]:0,corner=y&&i>=channels?raw[above-channels]:0;
      const bias=filter===0?0:filter===1?left:filter===2?up:filter===3?(left+up)>>1:paeth(left,up,corner);
      const value=raw[pos]=(raw[pos]+bias)&255;
      if(i%channels===3)assert(value===255,'Nonopaque Forest pixel');
      else rgb[out++]=value;
    }
  }
  return {info,rgb};
}

export function verifyForestPixels(png){
  const {info,rgb}=decode(png);
  const colors=new Set(), bins=new Set(),tiles=new Uint32Array(48);
  const low=[765,765,765,765],high=[0,0,0,0];
  const rows=new Uint8Array(height),columns=new Uint8Array(width);
  let detail=0;
  for(let y=0,p=0;y<height;y++)for(let x=0;x<width;x++,p+=3){
    const r=rgb[p],g=rgb[p+1],b=rgb[p+2],light=r+g+b;
    colors.add((r<<16)|(g<<8)|b);
    bins.add(((r>>4)<<8)|((g>>4)<<4)|(b>>4));
    const q=Number(x>=width/2)+2*Number(y>=height/2);
    low[q]=Math.min(low[q],light);high[q]=Math.max(high[q],light);
    if(light>0&&light<765)rows[y]=columns[x]=1;
    if(x&&y){
      const delta=k=>Math.max(Math.abs(r-rgb[k]),Math.abs(g-rgb[k+1]),Math.abs(b-rgb[k+2]));
      if(delta(p-3)>=8 && delta(p-width*3)>=8){
        tiles[Math.floor(y*6/height)*8+Math.floor(x*8/width)]++;
        detail++;
      }
    }
  }
  // Conservative blank/flat/partial screens. Texture thresholds do not
  // identify a building or replace independent visual review.
  assert(rows.every(Boolean)&&columns.every(Boolean),'Empty scanline or column');
  const texturedTiles=tiles.filter(n=>n>=16).length;
  assert(colors.size>=128 && bins.size>=24 && detail>=256 && texturedTiles>=8 &&
    high.every((v,i)=>v-low[i]>=16),'Flat or incomplete Forest scene');
  return {...info,pixelSha256:sha(rgb),colors:colors.size,colorBins:bins.size,detail,texturedTiles};
}

// An old PNG can have a new encoding. Compare decoded top-down 8-bit RGB
// against the independent default-framebuffer read and previous captures.
export function verifyFreshForestPixels(png,readbackSha256,priorPixelSha256=[]){
  const stats=verifyForestPixels(png);
  assert.equal(stats.pixelSha256,readbackSha256,'Canvas and WebGL readback differ');
  assert(stats.pixelSha256!==oldWideScene && !new Set(priorPixelSha256).has(stats.pixelSha256),'Stale Forest pixels');
  return stats;
}

// Invoke after the stock witness becomes ready. Never change the render
// scale, context state, clock or camera. Read before RAF presentation because
// this WebGL2 context does not preserve its drawing buffer across presentations.
export async function captureForestPixels(page){
  const {url,frame,readbackSha256}=await page.evaluate(async ({width,height})=>{
    const t=window.__mythwroughtTest,prior=t.civVisualWitnessFrame()?.frame;
    const requireValue=(v,reason)=>{if(!v)throw Error(reason);};
    requireValue(Number.isSafeInteger(prior) && !document.hidden,'Missing foreground visual witness');
    const {url,frame,rgb}=await new Promise((resolve,reject)=>{
      const id=requestAnimationFrame(()=>{
        clearTimeout(timer);
        try{
          const frame=structuredClone(t.civVisualWitnessFrame()),canvas=document.querySelector('#scene');
          requireValue(frame && Number.isSafeInteger(frame.frame) && frame.frame>prior &&
            frame.camera.aspect===width/height && frame.graphics.shaderReady===true &&
            frame.graphics.lost===false && frame.graphics.faults.length===0,'No new healthy stock draw');
          requireValue(canvas instanceof HTMLCanvasElement && canvas.width===width && canvas.height===height &&
            canvas.clientWidth===width && canvas.clientHeight===height,'Changed scene dimensions');
          const gl=canvas.getContext('webgl2');
          requireValue(gl && !gl.isContextLost() && gl.drawingBufferWidth===width && gl.drawingBufferHeight===height &&
            gl.getContextAttributes()?.alpha===false && gl.getParameter(gl.READ_FRAMEBUFFER_BINDING)===null &&
            gl.getParameter(gl.PIXEL_PACK_BUFFER_BINDING)===null && gl.getParameter(gl.READ_BUFFER)===gl.BACK &&
            gl.getParameter(gl.PACK_ROW_LENGTH)===0 && gl.getParameter(gl.PACK_SKIP_PIXELS)===0 &&
            gl.getParameter(gl.PACK_SKIP_ROWS)===0,'Unexpected WebGL read target');
          const data=new Uint8Array(width*height*4);
          gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,data);
          const url=canvas.toDataURL('image/png');
          requireValue(t.civVisualWitnessFrame()?.frame===frame.frame && !gl.isContextLost(),'Frame changed during capture');
          const rgb=new Uint8Array(width*height*3);
          for(let y=height-1,k=0;y>=0;y--)for(let x=0;x<width;x++){
            const i=(y*width+x)*4;
            requireValue(data[i+3]===255,'Incomplete WebGL readback');
            rgb[k++]=data[i];rgb[k++]=data[i+1];rgb[k++]=data[i+2];
          }
          resolve({url,frame,rgb});
        }catch(error){reject(error);}
      });
      const timer=setTimeout(()=>{cancelAnimationFrame(id);reject(Error('No fresh animation frame'));},5000);
    });
    const digest=await crypto.subtle.digest('SHA-256',rgb);
    return {url,frame,readbackSha256:Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('')};
  },{width,height});
  const prefix='data:image/png;base64,';
  assert(url.startsWith(prefix),'Missing canvas PNG');
  const png=Buffer.from(url.slice(prefix.length),'base64');
  assert.equal(prefix+png.toString('base64'),url,'Noncanonical canvas encoding');
  return {png,frame,stats:verifyFreshForestPixels(png,readbackSha256),readbackSha256};
}
