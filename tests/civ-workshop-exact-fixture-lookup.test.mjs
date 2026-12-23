import assert from 'node:assert/strict';
import test from 'node:test';
import {createHash} from 'node:crypto';
import {mkdirSync,mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {dirname,join} from 'node:path';
import {tmpdir} from 'node:os';
import {gzipSync} from 'node:zlib';
import {openWorkshopFixtureLookup} from '../tools/civilization/workshop-exact-fixture-lookup.mjs';

const hash=b=>createHash('sha256').update(b).digest('hex'), blob=x=>Buffer.from(JSON.stringify(x));
const canonicalId='fixture:example',sourceVersion=hash('example exact source');
const key={canonicalId,sourceVersion,localAnchor:[7,2,5],asset:'pack5:086'};
const ownerBasis='workshop-private-owner-selection-20260101-1200';
const plot={index:1,canonicalId,sourceVersion,payloadSha256:sourceVersion,origin:[48,4,0],turns:0,
  completeProjection:true,localBounds:{min:[0,0,0],max:[15,7,12]}};
const fixture={at:[55,6,5],asset:'pack5:086',id:216,owner:5,yaw:0,variant:'ledger-service',
  variantBasis:ownerBasis};
function packet(t,{plots=[plot],rows=[fixture],corruptBank=false}={}){
 const root=mkdtempSync(join(tmpdir(),'workshop-fixture-lookup-')),files={};
 t.after(()=>rmSync(root,{force:true,recursive:true}));
 const put=(p,normal,bytes=normal)=>{
  const dest=join(root,'site',p);mkdirSync(dirname(dest),{recursive:true});writeFileSync(dest,bytes);
  files[p]={bytes:normal.length,sha256:hash(normal)};
 };
 const raw=blob(rows),member=gzipSync(raw),file='strips/1-3.json.gz';
 put('workshop-data/index.json',blob({count:plots.length,worldId:'sample',plots}));
 put('workshop-data/strips.json',blob({width:16,worldId:'sample',stripes:{3:[{index:1,file,sha256:hash(raw),bytes:raw.length,count:rows.length}]}}));
 const prefix=Buffer.from([1,2,3,4]),bank=Buffer.concat([prefix,member]);
 put('src/workshop-paged-runtime.mjs',Buffer.from('  packed:'+JSON.stringify({['workshop-data/'+file]:[0,prefix.length,member.length]})+',\n'));
 put('workshop-data/offline/0.bin',bank,corruptBank?Buffer.from(bank.map((n,i)=>i===8?n^1:n)):bank);
 const pins=blob(files);writeFileSync(join(root,'files.json'),pins);
 return {root,pin:hash(pins)};
}
const get=(t,options)=>{const {root,pin}=packet(t,options);return openWorkshopFixtureLookup(root,pin);};
test('reads exact mounted baseline appearance with owner provenance but never Alpha authority',t=>{
 const v=get(t)(key);
 assert.deepEqual([v.state,v.variant,v.variantBasis,v.variantProvenance,v.alphaAuthority],['exact-workshop-baseline','ledger-service',ownerBasis,'workshop-owner-selection-record',false]);
 assert.deepEqual(v.worldAnchor,[55,6,5]);
 const noBasis=structuredClone(fixture);delete noBasis.variantBasis;
 const w=get(t,{rows:[noBasis]})(key);
 assert.deepEqual([w.variant,w.variantBasis,w.variantProvenance,w.alphaAuthority],['ledger-service',null,'visual-precedent-only',false]);
});
test('rejects a different source, asset, anchor, ambiguous row, or uncertified transform',t=>{
 const q=get(t);
 assert.equal(q({...key,sourceVersion:hash('other')}).reason,'no-exact-source-version');
 assert.equal(q({...key,asset:'pack5:087'}).reason,'different-fixture-asset-or-owner');
 assert.equal(q({...key,localAnchor:[7,2,99]}).reason,'anchor-outside-exact-source');
 assert.equal(get(t,{plots:[plot,{...plot,index:2}]})(key).reason,'ambiguous-source');
 assert.equal(get(t,{rows:[fixture,fixture]})(key).reason,'ambiguous-fixture-anchor');
 assert.equal(get(t,{plots:[{...plot,turns:1}]})(key).reason,'unsupported-workshop-plot-transform');
 assert.equal(get(t,{rows:[{...fixture,variant:null}]})(key).reason,'no-reusable-physical-variant');
});
test('requires matching externally pinned file directory and complete bank bytes',t=>{
 const {root}=packet(t);assert.throws(()=>openWorkshopFixtureLookup(root,hash('wrong')),/untrusted Workshop file index/);
 assert.throws(()=>get(t,{corruptBank:true})(key));
});
