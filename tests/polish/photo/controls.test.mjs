import test from 'node:test';
import assert from 'node:assert/strict';
import {mountPhotoControls} from '../../../src/polish/photo/controls.mjs';
import {createPhotoSession} from '../../../src/polish/photo/session.mjs';
class Element extends EventTarget{
  constructor(tag,doc){super();this.tag=tag;this.doc=doc;this.children=[];this.hidden=false;this.disabled=false;this.style={};}
  append(...nodes){for(const n of nodes){n.parent=this;this.children.push(n);}}
  setAttribute(k,v){this[k]=v;}
  removeAttribute(k){delete this[k];}
  focus(){this.doc.focused=this;}
  remove(){this.parent.children=this.parent.children.filter(n=>n!==this);}
  click(){if(!this.disabled)this.dispatchEvent(new Event('click'));}
}
function fixture(){
  const doc=new EventTarget(),win=new EventTarget(),frames=new Map(),urls=new Set();let id=0,draw,encode,shareDone;
  doc.createElement=tag=>new Element(tag,doc);doc.hidden=false;
  win.requestAnimationFrame=fn=>{frames.set(++id,fn);return id;};win.cancelAnimationFrame=i=>frames.delete(i);
  const root=doc.createElement('div'),canvas=doc.createElement('canvas');canvas.width=320;canvas.height=180;canvas.toBlob=fn=>{encode=fn;};
  const original={fov:73.5,hud:false,actions:true},state={...original};let recording=false;
  const session=createPhotoSession({host:{acquire(){if(recording)return null;state.hud=true;state.actions=false;return {originalFov:state.fov,setFov(v){state.fov=v;return true;},release(){Object.assign(state,original);}};},afterDraw(fn){draw=()=>fn(canvas);return ()=>{draw=null;};}},urls:{createObjectURL(){const url=`blob:${++id}`;urls.add(url);return url;},revokeObjectURL(url){urls.delete(url);}}});
  let saves=0;const exporter={save(){saves++;return {status:'requested'};},shareAvailable(){return true;},share(){return new Promise(resolve=>{shareDone=resolve;});}};
  const ui=mountPhotoControls({root,session,exporter,canvas,doc,win});
  const [enter,panel,status]=root.children,[exit,capture,label,preview,save,share]=panel.children,[slider]=label.children;
  function tick(){for(const [k,fn] of [...frames]){frames.delete(k);fn();}}
  return {doc,win,root,canvas,session,ui,original,state,frames,urls,enter,panel,status,exit,capture,slider,preview,save,share,tick,setRecording:v=>{recording=v;},draw:()=>draw?.(),encode:()=>encode?.(new Blob(['png'],{type:'image/png'})),finishShare:()=>shareDone({status:'shared'}),saves:()=>saves};
}
test('recorder denial, accessible controls, preview replacement and exact restore',()=>{
  const f=fixture();f.setRecording(true);f.enter.click();assert.equal(f.panel.hidden,true);f.setRecording(false);f.enter.click();assert.equal(f.doc.focused,f.exit);assert.equal(f.state.actions,false);
  f.slider.value='90';f.slider.dispatchEvent(new Event('input'));assert.equal(f.state.fov,90);
  f.capture.click();assert.equal(f.capture.disabled,true);f.draw();f.encode();f.tick();assert.equal(f.status.textContent,'Photo ready.');assert.equal(f.urls.size,1);assert.equal(f.preview.hidden,false);f.save.click();assert.equal(f.saves(),1);
  f.capture.click();assert.equal(f.urls.size,0);assert.equal(f.preview.hidden,true);f.draw();f.encode();f.tick();assert.equal(f.urls.size,1);
  f.exit.click();assert.deepEqual(f.state,f.original);assert.equal(f.urls.size,0);assert.equal(f.doc.focused,f.enter);assert.equal(f.frames.size,0);f.ui.dispose();
});
test('orientation, resize, pagehide, hidden, context loss and host interruption release pending draw',()=>{
  const f=fixture();for(const [target,event] of [[f.win,'orientationchange'],[f.win,'resize'],[f.win,'pagehide'],[f.canvas,'webglcontextlost'],[f.doc,'visibilitychange']]){
    f.enter.click();f.capture.click();if(target===f.doc)f.doc.hidden=true;target.dispatchEvent(new Event(event));f.doc.hidden=false;f.draw();assert.deepEqual(f.state,f.original);assert.equal(f.frames.size,0);assert.equal(f.session.snapshot().state,'idle');
  }f.enter.click();f.ui.interrupt('world switch');assert.deepEqual(f.state,f.original);f.ui.dispose();
});
test('stale encoder and share completion cannot restore preview or announce old session',async()=>{
  const f=fixture();f.enter.click();f.capture.click();f.draw();f.exit.click();f.enter.click();f.encode();assert.equal(f.urls.size,0);f.capture.click();f.draw();f.encode();f.tick();f.share.click();assert.equal(f.save.disabled,true);f.exit.click();f.enter.click();f.finishShare();await Promise.resolve();assert.equal(f.status.textContent,'Photo mode open.');assert.equal(f.urls.size,0);f.ui.dispose();assert.deepEqual(f.state,f.original);assert.equal(f.root.children.length,0);assert.equal(f.frames.size,0);
});
