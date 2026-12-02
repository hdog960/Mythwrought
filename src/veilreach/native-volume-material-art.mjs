// Reuse the actual shared Storybook material program, not a look-alike.
// Only its pure material color computation is imported. The native ray
// pass supplies world UV, analytic pixel footprint and upper-world fog.
import {STORYBOOK_MATERIAL_FRAGMENT_SHADER} from '../storybook-materials.mjs';
// Continuous grain for sky deepstone joins the underside and its exposed
// risers without stamping face-local strata across an island.
export const VEILREACH_DEEPSTONE_ART=String.raw`
vec2 veilreachRockUV(vec3 p){
  return p.xz+vec2(.65,-.5)*p.y;
}
float veilreachRockGrain(ivec2 cell){
  uint n=uint(cell.x)*1597334677u^uint(cell.y)*3812015801u;
  n=(n^(n>>16u))*2246822519u;
  return float((n^(n>>13u))&65535u)/65535.0;
}
vec3 veilreachDeepstoneArt(vec3 base,vec2 uv,float footprint,float distanceToEye){
  float detail=(1.0-smoothstep(25.0,105.0,distanceToEye))*(1.0-smoothstep(.16,.65,footprint));
  if(detail<=0.0)return base;
  vec2 p=uv*.8;
  ivec2 cell=ivec2(floor(p));
  vec2 t=smoothstep(vec2(0.0),vec2(1.0),fract(p));
  float a=mix(veilreachRockGrain(cell),veilreachRockGrain(cell+ivec2(1,0)),t.x);
  float b=mix(veilreachRockGrain(cell+ivec2(0,1)),veilreachRockGrain(cell+ivec2(1,1)),t.x);
  return base*(1.0+(mix(a,b,t.y)-.5)*.15*detail);
}
`;
export function veilreachMaterialArtSource(source=STORYBOOK_MATERIAL_FRAGMENT_SHADER){
  const helpers=source.indexOf('float hashCell('),main=source.indexOf('void main(){'),start=source.indexOf('  float tile=hashCell',main),end=source.indexOf('  float fog=smoothstep',start);
  if(helpers<0||main<=helpers||start<=main||end<=start||!source.includes('vec3 colored=mix(vColor,base*shade,near*.92);'))throw Error('unsupported Storybook material source');
  return source.slice(helpers,main)+'\nvec3 veilreachMaterialArt(vec3 vColor, vec2 vUv, int vMat, float near){\n'+source.slice(start,end)+'\nreturn mix(vColor,base*shade,near*.92);\n}\n';
}
export function veilreachFaceUV(p,axis,positive,tag){
  const [x,y,z]=p;
  return tag>=40?[axis===0?z:x,axis===1?z:y]:axis===0?[positive?z:-z,y]:axis===1?[positive?-z:z,x]:[positive?-x:x,y];
}
