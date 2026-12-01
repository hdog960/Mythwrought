import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {STORYBOOK_MATERIAL_FRAGMENT_SHADER} from '../src/storybook-materials.mjs';
import {VEILREACH_DISTANCE_OFFSET} from '../src/veilreach/distance.mjs';
import * as nonblockGeometry from '../src/nonblock/candidate-scene.mjs';
import {veilreachMaterialShader} from '../src/veilreach/material-presentation.mjs';

test('actual shared shader composition admits isolated proxy rock variants and refuses changed contracts',()=>{
  const main=readFileSync(new URL('../src/main.mjs',import.meta.url),'utf8');
  const start=main.indexOf('  const VS=['),end=main.indexOf('  let program,skyProgram',start);
  assert.ok(start>=0&&end>start);
  const {VS,FS}=new Function('VEILREACH_DISTANCE_OFFSET','STORYBOOK_MATERIAL_FRAGMENT_SHADER','nonblockGeometry',
    main.slice(start,end)+'\nreturn {VS,FS};')(VEILREACH_DISTANCE_OFFSET,STORYBOOK_MATERIAL_FRAGMENT_SHADER,nonblockGeometry);
  const vertex=veilreachMaterialShader(VS),fragment=veilreachMaterialShader(FS);
  assert.equal(vertex.role,'vertex');assert.equal(fragment.role,'fragment');
  assert.ok(vertex.source.includes('vVeilreachProxy=farOwner; vVeilreachEyeDelta=d;'));
  assert.ok(fragment.source.includes('vVeilreachProxy==1&&(vMat==3||vMat==19||vMat==42)'));
  assert.ok(fragment.source.includes('1.0-smoothstep(32.0,56.0,veilreachProbeDistance())'));
  assert.ok(fragment.source.includes('if(uVeilreachMaterialProbe==1&&veilreachProbeRock())'));
  assert.ok(fragment.source.includes('if(uVeilreachMaterialProbe==2&&veilreachProbeRock())'));
  assert.ok(fragment.source.includes('if(uVeilreachMaterialProbe==3&&veilreachProbeBlend()>0.0)'));
  assert.ok(fragment.source.includes('if(uArtQuality<.5)'));
  assert.ok(fragment.source.includes('return original;'));
  assert.ok(fragment.source.includes('vec3 colored=mix(vColor,base*shade,near*.92);'));
  assert.ok(!fragment.source.includes('sampler2D'));
  assert.equal(veilreachMaterialShader('#version 300 es\nvoid main(){}'),null);
  assert.throws(()=>veilreachMaterialShader(FS.replace('float veilreachArtFilter(vec2 uv,float distanceToEye){','float veilreachArtFilter(vec2 uv,float d){')),/contract changed/);
  assert.throws(()=>veilreachMaterialShader(VS.replace('vVeilreachRepeat=int(farOwner==1&&vMat>0&&vMat<20);','vVeilreachRepeat=0;')),/contract changed/);
  console.log(JSON.stringify({vertexBytes:vertex.source.length,fragmentBytes:fragment.source.length}));
});
