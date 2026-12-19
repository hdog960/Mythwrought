import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {inspectPrefabLayers,renderPrefabLayerSvg,summarizePrefabLayerInput} from '../tools/civilization/inspect-prefab-layers.mjs';

const sha=x=>createHash('sha256').update(x).digest('hex');
const lamp={at:[6,1,4],asset:'pack4:064',role:'furnishing',orientation:'north'};
const brick={at:[6,3,1],asset:'pack5:080',role:'wall',orientation:'north',variant:'hearth-running-bond'};
const original={id:'synthetic<&>fixture',placements:[lamp,brick]};
const sourceBytes=Buffer.from(JSON.stringify(original)),sourceSha=sha(sourceBytes);
const overlay={original,staticPlacements:[{...lamp,at:[6,3,2],orientation:'south'},brick]};
const reviewed={overlay,overlaySha:sha(JSON.stringify(overlay)),pinnedSourceSha:sourceSha};

test('stock wall-mount offsets distinguish absent authored backing and reviewed present backing',()=>{
 const before=inspectPrefabLayers({sourceBytes,sourceSha}), after=inspectPrefabLayers({sourceBytes,sourceSha,reviewed});
 assert.equal(before.mode,'authored-source');
 assert.equal(after.mode,'pinned-mount-input');
 assert.equal(after.provesNativePlacement,false);
 assert.deepEqual(before.fixtures[0],{at:[6,1,4],asset:'pack4:064',orientation:'north',policy:'wall-face',
  anchors:[{at:[6,1,5],presence:'absent'}],status:'missing-authored-backing'});
 assert.deepEqual(after.fixtures[0],{at:[6,3,2],asset:'pack4:064',orientation:'south',policy:'wall-face',
  anchors:[{at:[6,3,1],presence:'authored-structure',asset:'pack5:080',role:'wall'}],status:'authored-backing-present'});
 const svg=renderPrefabLayerSvg(before,1);
 assert.match(svg,/synthetic&lt;&amp;&gt;fixture/);
 assert.doesNotMatch(svg,/synthetic<&>fixture/);
 assert.match(svg,/6,1,5 absent/);
 assert.match(renderPrefabLayerSvg(after,3),/pack5:080/);
});
test('changed source, overlay digest or source-link cannot provide reviewed geometry',()=>{
 assert.throws(()=>inspectPrefabLayers({sourceBytes,sourceSha:'0'.repeat(64)}),/source pin/);
 assert.throws(()=>inspectPrefabLayers({sourceBytes,sourceSha,reviewed:{...reviewed,overlaySha:'0'.repeat(64)}}),/overlay pin/);
 assert.throws(()=>inspectPrefabLayers({sourceBytes,sourceSha,reviewed:{...reviewed,pinnedSourceSha:'0'.repeat(64)}}),/overlay pin/);
 const wrong={...overlay,original:{...original,id:'another'}};
 assert.throws(()=>inspectPrefabLayers({sourceBytes,sourceSha,reviewed:{overlay:wrong,overlaySha:sha(JSON.stringify(wrong)),pinnedSourceSha:sourceSha}}),/overlay pin/);
});
test('wide and dense layers remain inspectable without producing unreadable SVGs',()=>{
 for(const rows of [[lamp,{...brick,at:[200,1,4]}],Array(4097).fill(brick)]){
  const buf=Buffer.from(JSON.stringify({id:'bounded',placements:rows}));
  const report=inspectPrefabLayers({sourceBytes:buf,sourceSha:sha(buf)});
  assert.throws(()=>renderPrefabLayerSvg(report,rows[0].at[1]),/readable SVG/);
 }
});
test('standalone CLI writes SVG and JSON once and cannot overwrite source or previous output',()=>{
 const dir=mkdtempSync(join(tmpdir(),'prefab-layers-test-'));
 try{
  const cli=fileURLToPath(new URL('../tools/civilization/inspect-prefab-layers.mjs',import.meta.url));
  const input=join(dir,'source.json'),out=join(dir,'report.json');
  writeFileSync(input,sourceBytes);
  const run=output=>spawnSync(process.execPath,[cli,input,sourceSha,output,'1'],{encoding:'utf8'});
  assert.equal(run(out).status,0);
  assert.match(readFileSync(out+'.svg','utf8'),/missing-authored-backing/);
  const saved=readFileSync(out);
  assert.notEqual(run(out).status,0);assert.deepEqual(readFileSync(out),saved);
  assert.notEqual(run(input).status,0);assert.deepEqual(readFileSync(input),sourceBytes);
 }finally{rmSync(dir,{recursive:true,force:true});}
});

test('batch advisory distinguishes wrong overlay pin/raw input and bounds warnings, never returns layers',()=>{
 const input={canonicalId:original.id,sourceVersion:sourceSha,blueprint:original,mountedOverlay:overlay};
 const good=summarizePrefabLayerInput({...input,mountedOverlaySha256:reviewed.overlaySha});
 assert.equal(good.input,'pinned-mount-input');assert.equal(good.warningCount,0);
 const wrong=summarizePrefabLayerInput({...input,mountedOverlaySha256:'0'.repeat(64)});
 assert.equal(wrong.input,'raw-only');assert.equal(wrong.note,'no-matching-stock-mount-input');
 assert.deepEqual(wrong.warningClasses,{'missing-authored-backing':1});assert.deepEqual(wrong.firstWarnings[0].at,[6,1,4]);
 assert.ok(wrong.advisoryOnly&&!Object.hasOwn(wrong,'layers'));
 assert.equal(summarizePrefabLayerInput({...input,sourceVersion:'0'.repeat(64)}).input,'not-verified');
 const dense={id:'dense',placements:Array.from({length:20},(_,x)=>({...lamp,at:[x,1,4]}))};
 const many=summarizePrefabLayerInput({canonicalId:dense.id,sourceVersion:sha(JSON.stringify(dense)),blueprint:dense});
 assert.equal(many.firstWarnings.length,8);assert.equal(many.warningCount,20);
});
