// Isolated original shader perspective diagnostic, no world mutation or registry.
import {VS,FS} from './aw-original-terrain-shaders.mjs';
export const originalPerspectiveShaders=Object.freeze({vertex:VS,fragment:FS,selectionVertex:VS.replace('in vec3 aPos;','in float aKind; flat out float vKind; in vec3 aPos;').replace('vColor=aColor;','vKind=aKind; vColor=aColor;'),selectionFragment:`#version 300 es
precision highp float; precision highp int; flat in float vKind; out vec4 c;
void main(){uint d=uint(round(clamp(gl_FragCoord.z,0.,1.)*16777215.));c=vec4(float(d&255u),float((d>>8u)&255u),float((d>>16u)&255u),vKind)/255.;}`});
const sub=(a,b)=>a.map((x,i)=>x-b[i]),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>{const l=Math.hypot(...a);if(!l)throw Error('camera vector');return a.map(x=>x/l);};
export function perspectiveCamera(eye,target,tan=.7){const forward=norm(sub(target,eye)),right=norm(cross(forward,[0,1,0])),up=norm(cross(right,forward));return {eye,forward,right,up,tan,aspect:1};}
export function buildPerspectiveOracle(guard,terrain){
 const tris=[];for(const [kind,verts] of [[1,guard],[2,terrain]]){if(!(verts instanceof Float32Array)||verts.length%9||verts.length>196608*18)throw Error('triangle bounds');for(let i=0;i<verts.length;i+=9){const a=Array.from(verts.slice(i,i+3)),b=Array.from(verts.slice(i+3,i+6)),c=Array.from(verts.slice(i+6,i+9));tris.push({kind,a,e:sub(b,a),f:sub(c,a)});}}
 return {count:tris.length,cast(cam,x,y){
  const d=cam.forward.map((v,i)=>v+cam.right[i]*x*cam.tan*cam.aspect+cam.up[i]*y*cam.tan);let best=Infinity,ids=[];
  for(const t of tris){const h=cross(d,t.f),det=dot(t.e,h);if(Math.abs(det)<1e-10)continue;const s=sub(cam.eye,t.a),u=dot(s,h)/det;if(u< -1e-9||u>1+1e-9)continue;const q=cross(s,t.e),v=dot(d,q)/det;if(v< -1e-9||u+v>1+1e-9)continue;const z=dot(t.f,q)/det,depth=(1.0015-.1501/z+1)/2;if(z<=0||depth<0||depth>=1)continue;if(z<best-1e-7){best=z;ids=[t.kind];}else if(Math.abs(z-best)<1e-7&&!ids.includes(t.kind))ids.push(t.kind);}
  return best===Infinity?{ids:[0],depth:0}:{ids:ids.sort(),depth:(1.0015-.1501/best+1)/2};
 }};
}
export function packPerspectiveGeometry(guard,terrain){
 const n=(guard.length+terrain.length)/3;if(!Number.isInteger(n)||n>196608*6)throw Error('vertex cap');const out=new Float32Array(n*10);let p=0;
 for(const [kind,verts] of [[1,guard],[2,terrain]])for(let i=0;i<verts.length;i+=3){out.set([verts[i],verts[i+1],verts[i+2],...kind===1?[.64,.42,.24]:[.36,.51,.29],(i/3)%2,Math.floor(i/6)%2,kind===1?2:3,kind],p);p+=10;}return out;
}
