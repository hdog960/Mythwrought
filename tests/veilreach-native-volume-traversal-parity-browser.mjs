// R51 targeted shader equivalence: exact historical R50 module supplied by CI.
// One GPU bank at a time, unchanged packed bytes, actual generated terrain.
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright';
const out=process.env.VEILREACH_EVIDENCE??'artifacts/traversal-parity';
await mkdir(out,{recursive:true});
const browser=await chromium.launch({args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:320,height:240}});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
try{
  await page.goto(new URL('tests/',process.env.VEILREACH_ORIGIN??'http://127.0.0.1:4211/').href);
  await page.setContent('<canvas id="probe" width="128" height="96"></canvas>');
  const report=await page.evaluate(async()=>{
    const N=await import('/src/veilreach/native-volume.mjs');
    const R=await import('/src/veilreach/native-volume-r50-reference.mjs');
    const G=await import('/src/veilreach/generation.mjs');
    const D=await import('/src/veilreach/distance.mjs');
    const H=await import('/src/veilreach/native-volume-hybrid.mjs');
    const A=await import('/src/veilreach/native-volume-appearance.mjs');
    const terrain=G.createSkylands(180,G.VEILREACH_SOURCE_V2);
    const finish=g=>{let r;do{r=g.next()}while(!r.done);return r.value;};
    const focus={x:24,z:24,feet:120},masked=new Set(['sky:0,1,5','sky:1,1,6','sky:2,0,6','sky:1,2,6']);
    const rows=finish(D.prepareAtlas(terrain,8,8,undefined,120,{},()=>({...focus,masked})));
    const hybrid=finish(H.prepareVeilreachHybridBank(terrain,rows,focus,{masked}));
    if(!hybrid.volumes.length)throw Error('missing actual hybrid fixture');
    const entries=hybrid.volumes.slice(0,12);
    const full=entries.map(v=>N.buildVeilreachVolume(terrain,v.cx,v.cz,v.section)).filter(Boolean);
    if(full.length!==entries.length)throw Error('missing full native witness');
    const banks=[{name:'hybrid',packed:N.packVeilreachVolumeBank(entries)},{name:'full',packed:N.packVeilreachVolumeBank(full)}];
    // Independently recover plane presence from each retained-record prefix.
    let planeHeaders=0,planeRecords=0,absentPlaneDirections=0;
    const p=banks[0].packed;
    for(let i=0;i<p.count;i++){
      const at=i*p.paletteWidth*4,count=p.colors[at],directions=p.colors[at+1];
      const mask=p.colors[at+2]|p.colors[at+3]<<8;
      let expected=0;
      for(let j=0;j<count;j++){
        const direction=p.colors[at+64+j*4],plane=p.colors[at+65+j*4];
        if(direction<1||direction>6||plane>15)throw Error('invalid retained rectangle');
        expected|=1<<plane;planeRecords++;
      }
      if((directions&128)===0||mask!==expected)throw Error('retained plane header mismatch');
      for(let direction=1;direction<=6;direction++)if(directions&(1<<(direction-1)))
        for(let plane=2;plane<15;plane++)if(!(mask&(1<<plane)))absentPlaneDirections++;
      planeHeaders++;
    }
    const gl=document.querySelector('#probe').getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:true});
    if(!gl)throw Error('WebGL2 required');
    const compile=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;};
    const vs=compile(gl.VERTEX_SHADER,'#version 300 es\nvoid main(){vec2 p[3]=vec2[3](vec2(-1,-1),vec2(3,-1),vec2(-1,3));gl_Position=vec4(p[gl_VertexID],0.,1.);}');
    const fs=compile(gl.FRAGMENT_SHADER,'#version 300 es\nprecision highp float;uniform float cut;out vec4 color;void main(){gl_FragDepth=cut;color=vec4(0.,1.,1.,1.);}');
    const plane=gl.createProgram();gl.attachShader(plane,vs);gl.attachShader(plane,fs);gl.linkProgram(plane);
    if(!gl.getProgramParameter(plane,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(plane));
    const cut=gl.getUniformLocation(plane,'cut');gl.deleteShader(vs);gl.deleteShader(fs);
    gl.viewport(0,0,128,96);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.disable(gl.DITHER);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LESS);
    const norm=a=>{const l=Math.hypot(...a);return a.map(x=>x/l);};
    const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
    const center=entries[0].origin.map(n=>n+8);
    const poses=[
      {name:'under',eye:[42.56014237877791,51.06573751399982,28.540094919185375],target:[57,103,39]},
      {name:'close',eye:[57.89448465125959,130.2402375139993,39.76977665673309],target:[57,109,39]},
      {name:'signed-side',eye:center.map((n,i)=>n+[27,-5,-19][i]),target:center},
      {name:'reverse',eye:center.map((n,i)=>n+[-22,14,21][i]),target:center}
    ];
    const camera=p=>{const forward=norm(p.target.map((n,i)=>n-p.eye[i])),right=norm(cross(forward,[0,1,0])),up=cross(right,forward);return A.veilreachProductionVP({eye:p.eye,forward,right,up,aspect:128/96,tan:Math.tan(Math.PI/6)});};
    const appearance={skyLight:[1,1,1],fog:[.66,.77,.87],artQuality:1,fastReject:true};
    const clear=()=>{gl.clearColor(0,0,0,1);gl.clearDepth(1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);};
    const read=()=>{const p=new Uint8Array(128*96*4);gl.readPixels(0,0,128,96,gl.RGBA,gl.UNSIGNED_BYTE,p);return p;};
    const configs=poses.flatMap(p=>[0,1].flatMap(debug=>[null,.997,.9995].map(depth=>({p,debug,depth}))));
    const capture=(module,bank)=>{
      const gpu=module.createVeilreachVolumeGpu(gl);gpu.upload(bank);
      const frames=[];
      try{
        for(const {p,debug,depth} of configs){
          clear();gl.finish();const start=performance.now();
          gpu.draw(camera(p),p.eye,debug,new Set(),true,appearance);gl.finish();
          const ms=performance.now()-start;
          if(depth!==null){gl.useProgram(plane);gl.uniform1f(cut,depth);gl.drawArrays(gl.TRIANGLES,0,3);}
          const pixels=read(),error=gl.getError();if(error!==gl.NO_ERROR)throw Error('GL '+error);
          frames.push({name:p.name,debug,depth,ms,pixels});
        }
      }finally{gpu.dispose();}
      return frames;
    };
    const reports=[];let comparisons=0,changed=0,nonempty=0,occlusionChanged=0;
    for(const {name,packed} of banks){
      const a=capture(R,packed),b=capture(N,packed),cases=[];
      for(let i=0;i<a.length;i++){
        let differences=0,hits=0;const x=a[i],y=b[i];
        for(let j=0;j<x.pixels.length;j+=4){
          if(x.pixels.subarray(j,j+4).some((n,k)=>n!==y.pixels[j+k]))differences++;
          if(x.depth===null&&(x.pixels[j]||x.pixels[j+1]||x.pixels[j+2]))hits++;
        }
        if(x.depth!==null){const base=a.find(v=>v.name===x.name&&v.debug===x.debug&&v.depth===null);for(let j=0;j<x.pixels.length;j+=4)if(x.pixels.subarray(j,j+4).some((n,k)=>n!==base.pixels[j+k]))occlusionChanged++;}
        comparisons+=x.pixels.length/4;changed+=differences;nonempty+=hits;
        cases.push({pose:x.name,debug:x.debug,depth:x.depth,differences,hits,referenceMs:x.ms,candidateMs:y.ms});
      }
      reports.push({name,owners:packed.count,bytes:packed.bytes,cases});
    }
    gl.deleteProgram(plane);
    return {comparisons,changed,nonempty,occlusionChanged,planeHeaders,planeRecords,absentPlaneDirections,reports,error:gl.getError()};
  });
  await writeFile(join(out,'report.json'),JSON.stringify({reference:'9c2c9f020e08bd211e37dadecf77fa919c57e26d',candidate:process.env.VEILREACH_SOURCE,errors,...report},null,2));
  console.log(JSON.stringify(report));
  assert.equal(report.comparisons,589824);assert.equal(report.changed,0);assert.ok(report.nonempty>0&&report.occlusionChanged>0);assert.ok(report.planeHeaders>0&&report.planeRecords>0&&report.absentPlaneDirections>0);assert.equal(report.error,0);assert.deepEqual(errors,[]);
}finally{await browser.close();}
