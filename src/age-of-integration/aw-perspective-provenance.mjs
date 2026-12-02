// Independent winner-provenance diagnosis; does not loosen S104 tolerance.
import {VS,FS} from './aw-original-terrain-shaders.mjs';
export const S104_DEPTH_LIMIT=.000025;
export const diagnosticShaders=Object.freeze({vertex:VS,fragment:FS,
 witnessVertex:VS.replace('in vec3 aPos;','in float aTriangle; flat out highp float vTriangle; out vec4 clipWitness; in vec3 aPos;').replace('vColor=aColor;','clipWitness=gl_Position; vTriangle=aTriangle; vColor=aColor;'),
 witnessFragment:`#version 300 es
 precision highp float;precision highp int;flat in highp float vTriangle;
 layout(location=0) out vec4 depthBits;layout(location=1) out vec4 winner;
 vec4 pack(uint n){return vec4(float(n&255u),float((n>>8u)&255u),float((n>>16u)&255u),float((n>>24u)&255u))/255.;}
 void main(){depthBits=pack(floatBitsToUint(gl_FragCoord.z));winner=pack(uint(vTriangle));}`});
export function packTriangleProvenance(packed){
 if(!(packed instanceof Float32Array)||packed.length%30||packed.length>196608*60)throw Error('triangle buffer cap');
 const out=new Float32Array(packed.length);out.set(packed);for(let i=0;i<out.length;i+=10)out[i+9]=1+Math.floor(i/30);return out;
}
const edge=(a,b,x,y)=>(b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]);
export function capturedDepthPlane(clip,triangle,x,y,N,bits=null){
 if(!Number.isInteger(triangle)||triangle<1||triangle*12>clip.length||!Number.isInteger(N)||N<1||bits!==null&&(!Number.isInteger(bits)||bits<0||bits>12))return null;
 const p=[];for(let j=0;j<3;j++){const k=(triangle-1)*12+j*4,w=clip[k+3];if(!(w>0))return null;let xx=(clip[k]/w+1)*N/2,yy=(clip[k+1]/w+1)*N/2;if(bits!==null){const q=2**bits;xx=Math.round(xx*q)/q;yy=Math.round(yy*q)/q;}p.push([xx,yy,(clip[k+2]/w+1)/2]);}
 const [a,b,c]=p,den=edge(a,b,c[0],c[1]);if(Math.abs(den)<1e-12)return null;
 const weights=[edge(b,c,x,y)/den,edge(c,a,x,y)/den,edge(a,b,x,y)/den];return {depth:weights.reduce((s,v,i)=>s+v*p[i][2],0),minWeight:Math.min(...weights)};
}
export function decodeUint(bytes,i){return (bytes[i]+256*bytes[i+1]+65536*bytes[i+2]+16777216*bytes[i+3])>>>0;}
export function decodeDepthFloat(bytes,i){const a=new Uint32Array([decodeUint(bytes,i)]);return new Float32Array(a.buffer)[0];}
