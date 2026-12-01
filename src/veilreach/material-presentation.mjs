// Owner-local proposed material presentation. No shared shader mounting.
// The test harness applies this to the actual compiled terrain program,
// with mode 0 as its identical control. No textures, vertices or draw calls.
export function veilreachMaterialShader(source){
  const once=(a,b)=>{
    if(source.split(a).length!==2)throw Error('Veilreach shader contract changed: '+a.slice(0,64));
    source=source.replace(a,b);
  };
  if(!source.includes('vVeilreachSky,vVeilreachRepeat'))return null;
  if(source.includes('in vec3 aPos;')){
    once('flat out int vVeilreachSky,vVeilreachRepeat;',
      'flat out int vVeilreachSky,vVeilreachRepeat; flat out int vVeilreachProxy; out vec3 vVeilreachEyeDelta;');
    once('vVeilreachRepeat=int(farOwner==1&&vMat>0&&vMat<20);',
      'vVeilreachRepeat=int(farOwner==1&&vMat>0&&vMat<20); vVeilreachProxy=farOwner; vVeilreachEyeDelta=d;');
    return {role:'vertex',source};
  }
  if(!source.includes('float veilreachArtFilter('))return null;
  once('flat in int vVeilreachSky,vVeilreachRepeat;',
    'flat in int vVeilreachSky,vVeilreachRepeat; flat in int vVeilreachProxy; in vec3 vVeilreachEyeDelta; uniform int uVeilreachMaterialProbe;');
  // Explicit native Veilreach stone/deepstone/slate-scree-gneiss tag 42;
  // not grass, leaves, crafted masonry, ore,
  // snow, water or physical meshes. The shared shader and IDs stay intact.
  once('float veilreachArtFilter(vec2 uv,float distanceToEye){',
    `bool veilreachProbeRock(){return vVeilreachProxy==1&&(vMat==3||vMat==19||vMat==42);}
    float veilreachProbeDistance(){return length(vVeilreachEyeDelta);}
    float veilreachProbeBlend(){
      return veilreachProbeRock()?1.0-smoothstep(32.0,56.0,veilreachProbeDistance()):0.0;
    }
    float veilreachArtFilter(vec2 uv,float distanceToEye){`);
  // Mode 1 isolates distance/derivative filtering. Keep the original filter
  // and distance taper everywhere else, including distant silhouettes.
  once('return 1.0-smoothstep(mix(.035,.075,nearby),mix(.11,.26,nearby),max(footprint.x,footprint.y));',
    `float original=1.0-smoothstep(mix(.035,.075,nearby),mix(.11,.26,nearby),max(footprint.x,footprint.y));
    if(uVeilreachMaterialProbe==1&&veilreachProbeRock()){
      float revised=1.0-smoothstep(.075,.26,max(footprint.x,footprint.y));
      return mix(original,revised,veilreachProbeBlend());
    }
    return original;`);
  once('1.0-smoothstep(25.0,105.0,vDistance)',
    '1.0-smoothstep(25.0,105.0,(uVeilreachMaterialProbe==1&&veilreachProbeRock())?mix(vDistance,veilreachProbeDistance(),veilreachProbeBlend()):vDistance)');
  // Mode 2 leaves high-frequency artwork/filter unchanged and adds
  // derivative-limited block-scale relief to the existing world-space UV.
  // This is pigment, not invented physical strata or a fake geometry claim.
  once('void main(){',`float veilreachProbeRelief(){
      vec2 cell=floor(vTextureUv),local=fract(vTextureUv);
      vec2 footprint=fwidth(vTextureUv);
      float size=max(footprint.x,footprint.y);
      float readable=1.0-smoothstep(.22,.62,size);
      float variation=hashCell(cell+float(vMat)*17.0)-.5;
      vec2 border=min(local,1.0-local);
      vec2 aa=clamp(footprint,vec2(.012),vec2(.25));
      float seam=1.0-min(smoothstep(.025,.025+aa.x,border.x),smoothstep(.025,.025+aa.y,border.y));
      return 1.0+(.17*variation-.055*seam)*readable*veilreachProbeBlend();
    }
    void main(){`);
  // Mask mode writes only the actual eligible rock pixels; depth testing,
  // physical exclusions and geometry are unchanged. Economy stays intact
  // for both proposed material modes.
  once('if(uArtQuality<.5){',
    'if(uVeilreachMaterialProbe==3&&veilreachProbeBlend()>0.0){outColor=vec4(1.0,0.0,1.0,1.0);return;} if(uArtQuality<.5){');
  once('if(vVeilreachSky==1&&near==0.0){ outColor=vec4(mix(vColor*uSkyLight,uFog,worldFog(vDistance)),1.0); return; }',
    `if(vVeilreachSky==1&&near==0.0){
      vec3 flatColor=vColor;
      if(uVeilreachMaterialProbe==2&&veilreachProbeRock())flatColor*=veilreachProbeRelief();
      outColor=vec4(mix(flatColor*uSkyLight,uFog,worldFog(vDistance)),1.0);return;
    }`);
  once('vec3 colored=mix(vColor,base*shade,near*.92);',
    `vec3 colored=mix(vColor,base*shade,near*.92);
    if(uVeilreachMaterialProbe==2&&veilreachProbeRock())colored*=veilreachProbeRelief();`);
  return {role:'fragment',source};
}

// Install only in a controlled browser fixture, never in game startup.
export function installVeilreachMaterialProbe(transform){
  const proto=WebGL2RenderingContext.prototype;
  const originalSource=proto.shaderSource,originalUse=proto.useProgram;
  const locations=new WeakMap();
  const state={mode:0,vertex:0,fragment:0,applied:0,lastMode:-1};
  window.__veilreachMaterialProbe=state;
  proto.shaderSource=function(shader,source){
    const result=transform(source);
    if(result){state[result.role]++;source=result.source;}
    return originalSource.call(this,shader,source);
  };
  proto.useProgram=function(program){
    const result=originalUse.call(this,program);
    if(!program)return result;
    if(!locations.has(program))locations.set(program,this.getUniformLocation(program,'uVeilreachMaterialProbe'));
    const location=locations.get(program);
    if(location!==null){
      this.uniform1i(location,state.mode);
      state.applied++;state.lastMode=state.mode;
    }
    return result;
  };
}
