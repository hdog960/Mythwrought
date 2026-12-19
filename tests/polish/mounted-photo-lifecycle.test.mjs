import test from 'node:test';
import assert from 'node:assert/strict';
import {mountFixedPhoto} from '../../src/polish/photo/live.mjs';
function fixture(){
 const frames=new Map(),urls=new Set();let seq=0,recorder='idle',world={},allowed=true,depth=0,encoded=0,callback=null;
 class Element extends EventTarget{
  constructor(tag){super();this.tagName=tag;this.children=[];this.style={};this.hidden=false;this.disabled=false;this.textContent='';this.attributes={};}
  append(...children){for(const c of children){c.parent=this;this.children.push(c);}}
  remove(){if(this.parent)this.parent.children=this.parent.children.filter(c=>c!==this);}
  setAttribute(k,v){this.attributes[k]=v;}
  removeAttribute(k){delete this.attributes[k];delete this[k];}
  focus(){}
  click(){if(!this.disabled)this.dispatchEvent(new Event('click'));}
 }
 const doc=new EventTarget();doc.hidden=false;doc.createElement=t=>new Element(t);doc.body=new Element('body');
 const win=new EventTarget();win.navigator={};win.requestAnimationFrame=f=>{frames.set(++seq,f);return seq;};win.cancelAnimationFrame=i=>frames.delete(i);doc.defaultView=win;
 const root=new Element('root');root.ownerDocument=doc;
 const canvas=new Element('canvas');canvas.width=100;canvas.height=50;canvas.toBlob=cb=>{encoded++;callback=cb;};
 const mode=mountFixedPhoto({canvas,root,doc,win,camera:{suspend(){depth++;return ()=>depth--; }},canEnter:()=>allowed,worldToken:()=>world,recorderState:()=>recorder,urls:{createObjectURL(){const u='blob:'+ ++seq;urls.add(u);return u;},revokeObjectURL:u=>urls.delete(u)}});
 const find=(text,node=root)=>node.textContent===text?node:node.children.map(c=>find(text,c)).find(Boolean);
 const tick=()=>{const tasks=[...frames.values()];frames.clear();tasks.forEach(f=>f());};
 return {mode,root,doc,win,canvas,find,tick,urls,depth:()=>depth,encoded:()=>encoded,finish:()=>callback?.(new Blob(['photo'],{type:'image/png'})),setRecorder:v=>recorder=v,changeWorld:()=>world={},deny:()=>allowed=false};
}
test('mounted Photo controls deny recorder, capture on draw, expose preview and clean up on menu close',()=>{const f=fixture();f.setRecorder('recording');f.find('Photo mode').click();assert.equal(f.mode.active(),false);f.setRecorder('idle');f.find('Photo mode').click();assert.equal(f.mode.active(),true);assert.equal(f.depth(),1);f.find('Capture photo').click();assert.equal(f.encoded(),0);assert.equal(f.mode.confirm(),true);assert.equal(f.encoded(),1);f.finish();f.tick();assert.equal(f.urls.size,1);assert.equal(f.find('Save photo').disabled,false);f.mode.interrupt('menu closed');assert.equal(f.mode.active(),false);assert.equal(f.depth(),0);assert.equal(f.urls.size,0);f.mode.dispose();assert.equal(f.root.children.length,0);});
test('mounted Photo invalidation rejects stale encode and recorder or world changes',()=>{const f=fixture();f.find('Photo mode').click();f.find('Capture photo').click();f.mode.confirm();f.changeWorld();assert.equal(f.mode.confirm(),false);assert.equal(f.mode.active(),false);assert.equal(f.depth(),0);f.finish();f.tick();assert.equal(f.urls.size,0);f.find('Photo mode').click();f.find('Capture photo').click();f.setRecorder('finalizing');assert.equal(f.mode.confirm(),false);assert.equal(f.encoded(),1);assert.equal(f.mode.active(),false);f.mode.dispose();});
test('mounted Photo responds to visibility and resize, cancels pending draws',()=>{const f=fixture();f.find('Photo mode').click();f.find('Capture photo').click();f.doc.hidden=true;f.doc.dispatchEvent(new Event('visibilitychange'));assert.equal(f.mode.active(),false);assert.equal(f.mode.confirm(),false);assert.equal(f.encoded(),0);f.doc.hidden=false;f.find('Photo mode').click();f.win.dispatchEvent(new Event('resize'));assert.equal(f.mode.active(),false);assert.equal(f.depth(),0);f.mode.dispose();});
