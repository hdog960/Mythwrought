// Owner-local production draw adapter. No program, texture, atlas or
// physical owner allocation. The existing terrain pass owns program,
// resolved uniforms, depth state and physical draws; the hybrid exchange
// owns its private VAO and restores the caller's state.
import {veilreachProductionVP,veilreachProductionAppearance} from './native-volume-appearance.mjs';
export function createVeilreachProductionDraw(gl,bridge){
  if(!gl||typeof bridge?.draw!=='function')throw Error('invalid production draw owner');
  return function draw({program,attributes,camera,appearance,deferDrawValidation=false}){
    if(!program||!attributes)throw Error('missing terrain program');
    const {atPos,atColor,atUv,atMat}=attributes,locations=[atPos,atColor,atUv,atMat];
    if(locations.some(n=>!Number.isInteger(n)||n<0)||new Set(locations).size!==4)throw Error('invalid terrain attributes');
    const resolved=veilreachProductionAppearance(appearance);
    if(!resolved)throw Error('missing resolved production appearance');
    const vp=veilreachProductionVP(camera);
    let meshIndexCount=0;
    const result=bridge.draw({vp,eye:camera.eye,appearance:resolved,productionState:true,deferDrawValidation,drawMesh:({ranges,stride})=>{
      if(stride!==28)throw Error('unexpected packed terrain stride');
      gl.useProgram(program);
      for(const loc of locations)gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(atPos,3,gl.FLOAT,false,stride,0);
      gl.vertexAttribPointer(atColor,3,gl.UNSIGNED_BYTE,true,stride,20);
      gl.vertexAttribPointer(atUv,2,gl.FLOAT,false,stride,12);
      gl.vertexAttribPointer(atMat,1,gl.UNSIGNED_SHORT,false,stride,24);
      for(const {first,count} of ranges){gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,first*2);meshIndexCount+=count;}
    }});
    return {...result,meshIndexCount};
  };
}
