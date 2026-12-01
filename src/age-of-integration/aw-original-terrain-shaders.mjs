// Exact pinned main.mjs shader expressions; no shared edits or global IDs.
import {STORYBOOK_MATERIAL_FRAGMENT_SHADER} from '../storybook-materials.mjs';
const VEILREACH_DISTANCE_OFFSET=512,nonblockGeometry={NONBLOCK_SCENERY_MATERIAL:24};
export const VS=[
    '#version 300 es','precision highp float;',
    'in vec3 aPos; in vec3 aColor; in vec2 aUv; in float aMat;',
    'uniform vec3 uEye,uForward,uRight,uUp;',
    'uniform float uAspect,uTan;',
    'out vec3 vColor; out float vDistance; out vec2 vUv; flat out int vMat; flat out int vVeilreachFar; out float vPack2Alpha;',
    'void main(){ vec3 d=aPos-uEye;',
    'float x=dot(d,uRight); float y=dot(d,uUp); float z=dot(d,uForward);',
    `vVeilreachFar=int(aMat>=${VEILREACH_DISTANCE_OFFSET}.0);`,
    'float pz=vVeilreachFar==1&&z>68.0?z-0.0481:1.0015*z-0.1501;',
    'gl_Position=vec4(x/(uAspect*uTan),y/uTan,pz,z);',
    'vColor=aColor; vDistance=length(d); vUv=aUv; vMat=int(floor(aMat+.001))-vVeilreachFar*'+VEILREACH_DISTANCE_OFFSET+'; vPack2Alpha=fract(aMat); }'
  ].join('\n');
  // Reserved transparent-water material 20; legacy materials stay unchanged.
export const FS=STORYBOOK_MATERIAL_FRAGMENT_SHADER
    .replace('uniform vec3 uFog;',
      'uniform vec3 uFog; uniform vec3 uSkyLight; uniform float uCaveHaze;'+
      'flat in int vVeilreachFar;'+
      'float worldFog(float distanceToEye){ if(vVeilreachFar==1) return .08+.80*smoothstep(75.0,460.0,distanceToEye); return smoothstep(mix(29.0,9.0,uCaveHaze),'+
        'mix(68.0,27.0,uCaveHaze),distanceToEye); }')
    .replace('mix(vColor,uFog,distant)','mix(vColor*uSkyLight,uFog,distant)')
    .replace('mix(colored,uFog,fog)','mix(colored*uSkyLight,uFog,fog)')
    .replace('1.0-smoothstep(10.0,38.0,vDistance)',
      'vVeilreachFar==1?.65*(1.0-smoothstep(130.0,320.0,vDistance)):1.0-smoothstep(10.0,38.0,vDistance)')
    .replace('in float vDistance;','in float vDistance; in float vPack2Alpha;')
    .replace('void main(){',
      'void main(){ if(vMat==20){ float f=smoothstep(29.0,68.0,vDistance);'+
      'outColor=vec4(mix(vColor*uSkyLight,uFog,f),vPack2Alpha); return; }'+
      `if(vMat==${nonblockGeometry.NONBLOCK_SCENERY_MATERIAL}){ float f=smoothstep(29.0,68.0,vDistance);`+
      'outColor=vec4(mix(vColor,uFog,f),1.0); return; }'+
      'if(vMat==23){ float f=smoothstep(14.0,24.0,vDistance);'+
      'outColor=vec4(vColor,vPack2Alpha*(1.0-f)); return; }'
    ).replaceAll('smoothstep(29.0,68.0,vDistance)','worldFog(vDistance)');

