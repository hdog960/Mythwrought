// Targeted isolated visual witness. Serve repository at http://127.0.0.1:4173.
// Uses the original main.mjs shader expressions, GPU pipeline and scene ABI,
// not the production game loop or a separate player-facing world.
import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
import {chromium,webkit} from 'playwright';
const source=await readFile(new URL('../src/main.mjs',import.meta.url),'utf8');
const start=source.indexOf('  const VS=['),end=source.indexOf('  let program,skyProgram,atPos',start);
assert.ok(start>=0&&end>start);
const shaderExpressions=source.slice(start,end);
const out='artifacts/resonance-physical';await mkdir(out,{recursive:true});
for(const [name,engine] of [['chromium',chromium],['webkit',webkit]]){
 const browser=await engine.launch(name==='chromium'?{headless:true,args:['--no-sandbox','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}:{headless:true});
 try{
  for(const [width,height] of [[667,375],[844,390],[932,430]]){
   const context=await browser.newContext({viewport:{width,height},hasTouch:true,deviceScaleFactor:1,isMobile:true});
   try{
    const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/resonance-owned-witness',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><body style="margin:0;background:#142033"><main id="host" style="position:relative;width:100vw;height:100vh"><canvas id="view" style="width:100%;height:100%;display:block"></canvas></main>'}));
    await page.goto('http://127.0.0.1:4173/resonance-owned-witness');
    const data=await page.evaluate(async({shaderExpressions,width,height})=>{
      const [{VoxelWorld,BLOCK},{runtimeSectionForY},{createPhysicalCircuitScene},{mountCircuitStatus},{buildGpuPipeline},{STORYBOOK_MATERIAL_FRAGMENT_SHADER},{SKY_VERTEX_SHADER,SKY_FRAGMENT_SHADER},{VEILREACH_DISTANCE_OFFSET},nonblockGeometry]=await Promise.all([
        import('/src/voxel.mjs'),import('/src/world-height.mjs'),import('/src/resonance/devices48/physical-circuit-scene.mjs'),import('/src/resonance/devices48/circuit-status-dom.mjs'),import('/src/gpu-pipeline.mjs'),import('/src/storybook-materials.mjs'),import('/src/sky.mjs'),import('/src/veilreach/distance.mjs'),import('/src/nonblock/candidate-scene.mjs')]);
      const {VS,FS}=new Function('STORYBOOK_MATERIAL_FRAGMENT_SHADER','VEILREACH_DISTANCE_OFFSET','nonblockGeometry',shaderExpressions+'\nreturn {VS,FS};')(STORYBOOK_MATERIAL_FRAGMENT_SHADER,VEILREACH_DISTANCE_OFFSET,nonblockGeometry);
      const world=new VoxelWorld(179),y=240;world.set(-1,y,0,BLOCK.CRYSTAL);
      const before=JSON.stringify(world.save()),scene=createPhysicalCircuitScene({world,isResident:()=>true,generators:[{id:'source',model:'crystal',anchor:[-1,y,0],level:1}],lamps:[{id:'lamp',anchor:[0,y,1]}],machines:[{id:'gate',kind:'gate',anchor:[1,y,0],travel:2,speed:.5}],channels:[{id:'wire',x:0,y,z:0}]});
      const canvas=document.querySelector('#view');canvas.width=width;canvas.height=height;
      const gl=canvas.getContext('webgl2',{preserveDrawingBuffer:true});if(!gl)throw Error('WebGL2 unavailable');
      const gpu=buildGpuPipeline(gl,{terrainVertex:VS,terrainFragment:FS,skyVertex:SKY_VERTEX_SHADER,skyFragment:SKY_FRAGMENT_SHADER});
      const buffer=gl.createBuffer();if(!buffer)throw Error('buffer unavailable');
      const hud=mountCircuitStatus(document.querySelector('#host')),U=gpu.uniforms;
      function draw(){
        const mesh=scene.meshSection(0,0,runtimeSectionForY(y));gl.viewport(0,0,width,height);gl.clearColor(.04,.06,.1,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
        gl.useProgram(gpu.terrainProgram);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,mesh,gl.DYNAMIC_DRAW);
        for(const [index,count,offset] of [[gpu.atPos,3,0],[gpu.atColor,3,12],[gpu.atUv,2,24],[gpu.atMat,1,32]]){gl.enableVertexAttribArray(index);gl.vertexAttribPointer(index,count,gl.FLOAT,false,36,offset);}
        gl.uniform3fv(U.uEye,[.8,y+1,-3]);gl.uniform3fv(U.uForward,[0,0,1]);gl.uniform3fv(U.uRight,[1,0,0]);gl.uniform3fv(U.uUp,[0,1,0]);
        gl.uniform1f(U.uAspect,width/height);gl.uniform1f(U.uTan,Math.tan(72*Math.PI/360));gl.uniform3fv(U.uFog,[.04,.06,.1]);gl.uniform3fv(U.uSkyLight,[1,1,1]);gl.uniform1f(U.uCaveHaze,0);gl.uniform1f(U.uArtQuality,0);
        gl.drawArrays(gl.TRIANGLES,0,mesh.length/9);
        const pixels=new Uint8Array(width*height*4);gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
        let visible=0,hash=2166136261;for(let i=0;i<pixels.length;i+=4){if(pixels[i]>40||pixels[i+1]>40||pixels[i+2]>40)visible++;hash=Math.imul(hash^pixels[i]^pixels[i+1]<<8^pixels[i+2]<<16,16777619);}
        if(gl.getError()!==gl.NO_ERROR)throw Error('WebGL drawing error');return {visible,hash,vertices:mesh.length/9};
      }
      const initial=draw();scene.step({tick:0,desired:{gate:1}});scene.step({tick:1,desired:{gate:1}});hud.update(scene.status());const powered=draw();
      world.set(-1,y,0,BLOCK.AIR);scene.step({tick:2,desired:{gate:1}});hud.update(scene.status());const outage=draw();world.set(-1,y,0,BLOCK.CRYSTAL);
      const label=document.querySelector('[role=status]'),rect=label.getBoundingClientRect();
      return {initial,powered,outage,position:scene.mechanismGeometry()[0].position,label:label.textContent,pointer:getComputedStyle(label).pointerEvents,rect:{left:rect.left,right:rect.right,top:rect.top,bottom:rect.bottom},saveUnchanged:JSON.stringify(world.save())===before};
    },{shaderExpressions,width,height});
    assert.ok(data.initial.visible>100&&data.powered.visible>100&&data.outage.visible>100);
    assert.notEqual(data.initial.hash,data.powered.hash);assert.notEqual(data.powered.hash,data.outage.hash);
    assert.equal(data.position,.5);assert.match(data.label,/POWER LOW/);assert.equal(data.pointer,'none');
    assert.ok(data.rect.left>=0&&data.rect.right<=width&&data.rect.top>=0&&data.rect.bottom<=height);
    // Terrain was deliberately edited for outage, so schema identity is checked
    // separately by native tests; do not treat a save edit/revert as byte parity.
    assert.deepEqual(errors,[]);await page.screenshot({path:out+'/'+name+'-'+width+'x'+height+'.png'});
    console.log('PASS isolated original shader/ABI mobile witness',JSON.stringify({name,width,height,...data}));
   }finally{await context.close();}
  }
 }finally{await browser.close();}
}
