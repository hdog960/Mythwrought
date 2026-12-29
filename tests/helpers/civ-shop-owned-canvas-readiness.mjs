import assert from'node:assert/strict';
import{measureOwnedCanvas,verifyCanvasRasterGeometry}from'./civ-owned-canvas-raster.mjs';
/** Wait only for the actual owned canvas, not a guessed CSS size or sleep.
 * Preserve final measured drawing/layout and exact failure text on refusal. */
export async function awaitOwnedCanvasLayout(page,planned,{timeoutMs=12000,layoutBatch=false,record=async()=>{}}={}){
 const locator=page.locator('#scene'),samples=[],start=Date.now();let streak=0,last=-1,previous;
 if(!layoutBatch)await page.evaluate(()=>window.__mythwroughtTest.startCivVisualWitness());
 try{
  while(Date.now()-start<timeoutMs){
   // In slow software rendering, serial host round trips can miss frames.
   // Require the independent locator rect to match every sampled DOM rect.
   let reads,rect;
   if(layoutBatch){
    let timer;
    try{
     const batch=await Promise.race([
      Promise.all([page.evaluate(measureOwnedCanvas,{layoutBatch:true,width:planned.width,height:planned.height}),locator.boundingBox()]),
      new Promise(done=>{timer=setTimeout(()=>done(null),Math.max(0,start+timeoutMs-Date.now()));})]);
     if(!batch)break;
     [reads,rect]=batch;
    }finally{clearTimeout(timer);}
   }else{reads=[await page.evaluate(measureOwnedCanvas)];rect=await locator.boundingBox();}
   for(const measured of reads){
   let raster,reason;try{raster=verifyCanvasRasterGeometry(measured,rect,planned);}catch(e){reason=String(e.message??e);}
   const sample={rect,client:measured.client,drawing:measured.drawing,dpr:measured.dpr,renderPreset:measured.renderPreset,renderScale:measured.renderScale,viewport:measured.viewport,renderedFrame:measured.renderedFrame,witnessFrame:measured.witness?.frame??null,...(reason?{reason}:{raster})};
   if(samples.length>=24)samples.shift();samples.push(sample);
   if(reason){streak=0;previous=undefined;}else if(measured.renderedFrame>last){const shape=JSON.stringify({rect,client:measured.client,drawing:measured.drawing,dpr:measured.dpr,preset:measured.renderPreset,scale:measured.renderScale,viewport:measured.viewport,raster});streak=shape===previous?streak+1:1;previous=shape;if(streak>=3&&Date.now()-start<timeoutMs){await record({ready:true,planned,samples,stableFrames:streak});return {measured,raster};}}
   if(measured.renderedFrame>last)last=measured.renderedFrame;
   }
   if(!layoutBatch)await page.evaluate(()=>new Promise(requestAnimationFrame));
  }await record({ready:false,planned,samples,stableFrames:streak});throw Error('Owned canvas layout did not reach exact planned drawing buffer');
 }finally{await page.evaluate(()=>window.__mythwroughtTest.stopCivVisualWitness());}
}
