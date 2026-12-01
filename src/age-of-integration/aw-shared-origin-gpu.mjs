// S85 common-frame shader adapter, retaining original fragment and projection.
// Only bounded origin offsets and relative eye enter GPU float32 uniforms.
import {VS} from './aw-original-terrain-shaders.mjs';
export const SHARED_VS=VS.replace('uniform vec3 uEye,uForward,uRight,uUp;','uniform vec3 uEye,uForward,uRight,uUp,uPatchOffset;').replace('vec3 d=aPos-uEye;','vec3 d=(aPos+uPatchOffset)-uEye;');
export function bindAWSharedPatch(gl,program,frame,origin){
 if(!frame||typeof frame.patch!=='function'||frame.isCurrent()!==true)return false;
 const p=frame.patch(origin);
 if(!p||frame.isCurrent()!==true)return false;
 const eye=gl.getUniformLocation(program,'uEye'),offset=gl.getUniformLocation(program,'uPatchOffset');
 if(eye===null||offset===null)return false;
 gl.uniform3fv(eye,p.eye);gl.uniform3fv(offset,p.offset);
 return frame.isCurrent()===true;
}
