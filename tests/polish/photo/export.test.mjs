import test from 'node:test';
import assert from 'node:assert/strict';
import {createPhotoExport} from '../../../src/polish/photo/export.mjs';
function fixture(mime='image/png'){
  const p={mime,blob:new Blob(['frame'],{type:mime}),url:'blob:fixture'};
  let state={state:'ready',preview:p},clicked=0,removed=0,attached=0,shared=[];
  const anchor={download:'',click(){clicked++;},remove(){removed++;}};
  const document={body:{appendChild(){attached++;}},createElement(tag){assert.equal(tag,'a');return anchor;}};
  const navigator={userActivation:{isActive:true},canShare:()=>true,share(data){shared.push(data);return Promise.resolve();}};
  const api=createPhotoExport({session:{snapshot:()=>state},document,navigator});
  return {api,p,anchor,navigator,document,shared,counts:()=>[clicked,removed,attached],exit:()=>{state={state:'idle',preview:null};}};
}
test('explicit save uses existing URL and actual MIME extension, then removes anchor',()=>{for(const [mime,ext] of [['image/png','png'],['image/jpeg','jpg'],['image/webp','webp']]){const f=fixture(mime);assert.deepEqual(f.counts(),[0,0,0]);assert.equal(f.api.save().status,'requested');assert.equal(f.anchor.href,f.p.url);assert.equal(f.anchor.download,`mythwrought-photo.${ext}`);assert.deepEqual(f.counts(),[1,1,1]);}});
test('idle, invalid MIME or nonlocal URL cannot export',async()=>{for(const edit of [f=>f.exit(),f=>{f.p.url='https://example.invalid';},f=>{f.p.mime='text/html';},f=>{f.p.blob={type:'image/png',size:16777217};}]){const f=fixture();edit(f);assert.equal(f.api.save().status,'unavailable');assert.equal((await f.api.share()).status,'unavailable');assert.equal(f.api.shareAvailable(),false);assert.deepEqual(f.counts(),[0,0,0]);}});
test('file share is feature detected and sends exact captured bytes only',async()=>{const f=fixture('image/jpeg');assert.equal(f.api.shareAvailable(),true);const pending=f.api.share();assert.equal(f.shared.length,1);assert.equal((await pending).status,'shared');const data=f.shared[0];assert.deepEqual(Object.keys(data),['files']);assert.equal(data.files[0].name,'mythwrought-photo.jpg');assert.equal(data.files[0].type,'image/jpeg');assert.equal(await data.files[0].text(),'frame');assert.deepEqual(f.counts(),[0,0,0]);});
test('no activation denies export without side effects',async()=>{const f=fixture();f.navigator.userActivation.isActive=false;assert.equal(f.api.save().status,'gesture-required');assert.equal((await f.api.share()).status,'gesture-required');assert.equal(f.shared.length,0);assert.deepEqual(f.counts(),[0,0,0]);});
test('unsupported, rejected and cancelled share never auto-download',async()=>{const f=fixture();f.navigator.canShare=()=>false;assert.equal(f.api.shareAvailable(),false);assert.equal((await f.api.share()).status,'unsupported');f.navigator.canShare=()=>true;f.navigator.share=()=>Promise.reject(Object.assign(Error(),{name:'AbortError'}));assert.equal((await f.api.share()).status,'cancelled');f.navigator.share=()=>{throw Error();};assert.equal((await f.api.share()).status,'failed');assert.deepEqual(f.counts(),[0,0,0]);});
test('share lock and stale completion after exit',async()=>{const f=fixture();let resolve;f.navigator.share=()=>new Promise(r=>{resolve=r;});const pending=f.api.share();assert.equal(f.api.shareAvailable(),false);assert.equal((await f.api.share()).status,'busy');assert.equal(f.api.save().status,'busy');f.exit();resolve();assert.equal((await pending).status,'stale');assert.equal(f.api.save().status,'unavailable');});
test('download fault cleans up and unsupported browser is explicit',()=>{const f=fixture();f.anchor.click=()=>{throw Error();};assert.equal(f.api.save().status,'failed');assert.deepEqual(f.counts(),[0,1,1]);delete f.anchor.download;assert.equal(f.api.save().status,'unsupported');});
