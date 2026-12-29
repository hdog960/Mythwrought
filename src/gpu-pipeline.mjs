// MYTHWROUGHT v0.10 Gate A: WebGL2 shader and dynamic-buffer reconstruction.
// Graphics handles are process-local ephemeral data. They are never saved in a
// seed, journal, mirror, device vault or other player-controlled storage.
function compiledShader(gl,type,source){
  const shader=gl.createShader(type);
  if(!shader)throw Error('WebGL shader allocation failed');
  gl.shaderSource(shader,source);gl.compileShader(shader);
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)){
    const reason=gl.getShaderInfoLog(shader)||'unknown shader error';
    gl.deleteShader(shader);
    throw Error('Shader compile failed: '+reason);
  }
  return shader;
}
export function linkedProgram(gl,vs,fs,{attributeLocations}={}){
  const vertex=compiledShader(gl,gl.VERTEX_SHADER,vs);
  let fragment=null,program=null;
  try{
    fragment=compiledShader(gl,gl.FRAGMENT_SHADER,fs);
    program=gl.createProgram();
    if(!program)throw Error('WebGL program allocation failed');
    gl.attachShader(program,vertex);
    gl.attachShader(program,fragment);
    if(attributeLocations){
      for(const [name,location] of Object.entries(attributeLocations))gl.bindAttribLocation(program,location,name);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))
      throw Error('WebGL program link failed: '+(gl.getProgramInfoLog(program)||'unknown error'));
    return program;
  }catch(error){
    if(program)gl.deleteProgram(program);
    throw error;
  }finally{
    gl.deleteShader(vertex);
    if(fragment)gl.deleteShader(fragment);
  }
}
/** Keep the base-colors fragment path and reuse the existing terrain buffers. */
export function buildEconomyTerrain(gl,{vertex,fragment,attributeLocations,uniformNames}){
  const qualityUniform='uniform float uArtQuality;';
  if(!fragment.includes(qualityUniform))throw Error('Missing terrain quality uniform');
  const source=fragment.replace(qualityUniform,'const float uArtQuality = 0.0;');
  const program=linkedProgram(gl,vertex,source,{attributeLocations});
  try{
    const uniforms=Object.fromEntries(uniformNames.map(name=>[name,gl.getUniformLocation(program,name)]));
    return {program,uniforms};
  }catch(error){
    gl.deleteProgram(program);
    throw error;
  }
}

export function buildGpuPipeline(gl,{terrainVertex,terrainFragment,skyVertex,skyFragment,skyFragmentOverride,skyFragmentAppearance}){
  if(!gl||[terrainVertex,terrainFragment,skyVertex,skyFragment].some(v=>typeof v!=='string'||!v.length))
    throw Error('Invalid WebGL pipeline sources');
  const resources={terrainProgram:null,skyProgram:null,outlineBuffer:null,skyRefined:false};
  try{
    resources.terrainProgram=linkedProgram(gl,terrainVertex,terrainFragment);
    if(typeof skyFragmentAppearance==='string'&&skyFragmentAppearance&&
       skyFragmentAppearance!==skyFragmentOverride&&skyFragmentAppearance!==skyFragment){
      try{
        resources.skyProgram=linkedProgram(gl,skyVertex,skyFragmentAppearance);
        resources.skyRefined=true;
      }catch{/* Keep the lunar-only shader available. */}
    }
    if(!resources.skyProgram&&typeof skyFragmentOverride==='string'&&skyFragmentOverride&&skyFragmentOverride!==skyFragment){
      try{
        resources.skyProgram=linkedProgram(gl,skyVertex,skyFragmentOverride);
        resources.skyRefined=true;
      }catch{/* Retry the same sky pass with its original shader. */}
    }
    if(!resources.skyProgram)resources.skyProgram=linkedProgram(gl,skyVertex,skyFragment);
    gl.useProgram(resources.terrainProgram);
    resources.atPos=gl.getAttribLocation(resources.terrainProgram,'aPos');
    resources.atColor=gl.getAttribLocation(resources.terrainProgram,'aColor');
    resources.atUv=gl.getAttribLocation(resources.terrainProgram,'aUv');
    resources.atMat=gl.getAttribLocation(resources.terrainProgram,'aMat');
    for(const index of [resources.atPos,resources.atColor,resources.atUv,resources.atMat]){
      if(index<0)throw Error('Missing required voxel vertex attribute');
      gl.enableVertexAttribArray(index);
    }
    resources.uniforms={};
    for(const key of ['uEye','uForward','uRight','uUp','uAspect','uTan','uFog','uArtQuality','uSkyLight','uCaveHaze'])
      resources.uniforms[key]=gl.getUniformLocation(resources.terrainProgram,key);
    resources.skyUniforms={
      resolution:gl.getUniformLocation(resources.skyProgram,'uResolution'),
      yaw:gl.getUniformLocation(resources.skyProgram,'uYaw'),
      pitch:gl.getUniformLocation(resources.skyProgram,'uPitch'),
      sunScreen:gl.getUniformLocation(resources.skyProgram,'uSunScreen'),
      sunVisibility:gl.getUniformLocation(resources.skyProgram,'uSunVisibility'),
      horizon:gl.getUniformLocation(resources.skyProgram,'uHorizon'),
      zenith:gl.getUniformLocation(resources.skyProgram,'uZenith'),
      cloud:gl.getUniformLocation(resources.skyProgram,'uCloud'),
      ridge:gl.getUniformLocation(resources.skyProgram,'uRidge'),
      fog:gl.getUniformLocation(resources.skyProgram,'uSkyFog'),
      sunColor:gl.getUniformLocation(resources.skyProgram,'uSunColor'),
      lunarScreen:gl.getUniformLocation(resources.skyProgram,'uLunarScreen[0]'),
      lunarPhase:gl.getUniformLocation(resources.skyProgram,'uLunarPhase[0]'),
      lunarColor:gl.getUniformLocation(resources.skyProgram,'uLunarColor[0]'),
      lunarRadius:gl.getUniformLocation(resources.skyProgram,'uLunarRadius[0]'),
      lunarVisibility:gl.getUniformLocation(resources.skyProgram,'uLunarVisibility[0]'),
      starVisibility:gl.getUniformLocation(resources.skyProgram,'uStarVisibility'),
      twinkleAngle:gl.getUniformLocation(resources.skyProgram,'uTwinkleAngle'),
      twinkleAmplitude:gl.getUniformLocation(resources.skyProgram,'uTwinkleAmplitude'),
      cloudShiftA:gl.getUniformLocation(resources.skyProgram,'uCloudShiftA'),
      cloudShiftB:gl.getUniformLocation(resources.skyProgram,'uCloudShiftB'),
      s5Type:gl.getUniformLocation(resources.skyProgram,'uS5EventType'),
      s5Strength:gl.getUniformLocation(resources.skyProgram,'uS5EventStrength'),
      s5Progress:gl.getUniformLocation(resources.skyProgram,'uS5EventProgress'),
      s5Center:gl.getUniformLocation(resources.skyProgram,'uS5EventCenter'),
      s5Vector:gl.getUniformLocation(resources.skyProgram,'uS5EventVector'),
      s5Color:gl.getUniformLocation(resources.skyProgram,'uS5EventColor')
    };
    resources.outlineBuffer=gl.createBuffer();
    if(!resources.outlineBuffer)throw Error('WebGL outline buffer allocation failed');
    gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.CULL_FACE);
    return resources;
  }catch(error){
    if(resources.outlineBuffer)gl.deleteBuffer(resources.outlineBuffer);
    if(resources.terrainProgram)gl.deleteProgram(resources.terrainProgram);
    if(resources.skyProgram)gl.deleteProgram(resources.skyProgram);
    throw error;
  }
}

// A terrain upload has one immutable Float32 tag per vertex. Inspect all of
// them (including non-provoking and unreferenced vertices) once, before the
// staging array goes away. Only specialize the exact, supported tag domain.
export function terrainPalette(vertices){
  if(!(vertices instanceof Float32Array)||!vertices.length||vertices.length%9)return null;
  let mask=0;
  for(let i=8;i<vertices.length;i+=9){
    const n=vertices[i],tag=Math.floor(n);
    if(!(n>=0&&n-tag<=.99&&tag<=44))return null;
    if(tag<=19)mask|=1<<tag;
    else if(tag===31)mask|=(1<<20)|1;
    else if(tag===32)mask|=(1<<21)|(1<<3);
    else if(tag!==20&&tag!==21&&tag!==23&&tag!==24&&tag<40)return null;
  }
  // Keep a bounded set of shared supersets instead of compiling a
  // different program for every combination of ground and tree tags.
  const roof=1|(1<<3),ground=0x7f|(1<<18);
  for(const family of [roof,ground,roof|(1<<20)|(1<<21),ground|(1<<20)|(1<<21)])
    if((mask&family)===mask)return family;
  return null;
}

// Constants only eliminate unreachable tests. Keep the shared source for
// all selected material expressions, lighting, fog and alpha. Compact Pack 1
// decodes to material 0 and compact Pack 3 to stone (3).
export function terrainPaletteFragment(fragment,mask,pack1,roof){
  const filtered=fragment.replace(/\bvMat==(\d+)\b/g,(test,n)=>
    +n<=19&&!(mask&(1<<n))?'false':test);
  const sampled=mask&(1<<20)?pack1(filtered):filtered;
  return mask&(1<<21)?roof(sampled):sampled;
}

// One cache per context. A retired or replaced WebGLBuffer cannot lend its
// palette to a new upload. Unknown layouts and failed links use the original
// already-bound terrain program. Each draw still runs exactly once.
export function createTerrainPaletteCache(gl,{vertex,fragment,attributeLocations,uniformNames,pack1,roof}){
  const buffers=new WeakMap(),programs=new Map();
  function lookup(mask){
    if(mask==null)return null;
    if(programs.has(mask))return programs.get(mask);
    let pass=null,program;
    try{
      const source=terrainPaletteFragment(fragment,mask,pack1,roof);
      program=linkedProgram(gl,vertex,source,{attributeLocations});
      const uniforms=Object.fromEntries(uniformNames.map(k=>[k,gl.getUniformLocation(program,k)]));
      pass={program,uniforms,sampler:gl.getUniformLocation(program,'uCompactPack1Samples')};
    }catch(error){
      if(program)gl.deleteProgram(program);
      console.warn('Using shared terrain shader',error);
    }
    programs.set(mask,pass);
    return pass;
  }
  return {
    record(buffer,vertices){buffers.set(buffer,terrainPalette(vertices));},
    frame(restore,setUniforms){
      const bound=new Set();
      return (buffer,draw)=>{
        // The separate packed opaque path binds a constant aMat of zero.
        const pass=lookup(buffer===null?9:buffers.get(buffer));
        if(!pass)return draw();
        gl.useProgram(pass.program);
        try{
          if(!bound.has(pass)){
            setUniforms(pass.uniforms);
            if(pass.sampler!==null)gl.uniform1i(pass.sampler,0);
            bound.add(pass);
          }
          return draw();
        }finally{gl.useProgram(restore);}
      };
    }
  };
}
