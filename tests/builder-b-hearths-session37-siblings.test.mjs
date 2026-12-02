import test from 'node:test';
import assert from 'node:assert/strict';
import {getHearthsSession20Services} from '../src/building-pool/builder-b-hearths/session20-services.mjs';
import {getHearthsSession21Services} from '../src/building-pool/builder-b-hearths/session21-services.mjs';
import {getHearthsSession22Services} from '../src/building-pool/builder-b-hearths/session22-services.mjs';
import {getHearthsSession23Services} from '../src/building-pool/builder-b-hearths/session23-services.mjs';
import {getHearthsSession24Services} from '../src/building-pool/builder-b-hearths/session24-services.mjs';
import {getHearthsSession25Services} from '../src/building-pool/builder-b-hearths/session25-services.mjs';
import {getHearthsSession26Services} from '../src/building-pool/builder-b-hearths/session26-services.mjs';
import {getHearthsSession28Services} from '../src/building-pool/builder-b-hearths/session28-services.mjs';
import {getHearthsSession29Services} from '../src/building-pool/builder-b-hearths/session29-services.mjs';
import {getHearthsSession30Services} from '../src/building-pool/builder-b-hearths/session30-services.mjs';
import {getHearthsSession31Services} from '../src/building-pool/builder-b-hearths/session31-services.mjs';
import {getHearthsSession32Services} from '../src/building-pool/builder-b-hearths/session32-services.mjs';
import {getHearthsSession33Services} from '../src/building-pool/builder-b-hearths/session33-services.mjs';
import {getHearthsSession34Services} from '../src/building-pool/builder-b-hearths/session34-services.mjs';
import {getHearthsSession35Services} from '../src/building-pool/builder-b-hearths/session35-services.mjs';
import {getHearthsSession36Services} from '../src/building-pool/builder-b-hearths/session36-services.mjs';
import {getHearthsSession37Services} from '../src/building-pool/builder-b-hearths/session37-services.mjs';
import {getHearthsSession25BearingSuccessors} from '../src/building-pool/builder-b-hearths/session25-bearing.mjs';
import {getHearthsSession26BearingSuccessors} from '../src/building-pool/builder-b-hearths/session26-bearing.mjs';
import {getHearthsSession27BearingSuccessors} from '../src/building-pool/builder-b-hearths/session27-bearing.mjs';
import {getHearthsSession28BearingSuccessors} from '../src/building-pool/builder-b-hearths/session28-bearing.mjs';
import {getHearthsSession29BearingSuccessors} from '../src/building-pool/builder-b-hearths/session29-bearing.mjs';
import {getHearthsSession30BearingSuccessors} from '../src/building-pool/builder-b-hearths/session30-bearing.mjs';
import {getHearthsSession31BearingSuccessors} from '../src/building-pool/builder-b-hearths/session31-bearing.mjs';
import {getHearthsSession32BearingSuccessors} from '../src/building-pool/builder-b-hearths/session32-bearing.mjs';
import {getHearthsSession33BearingSuccessors} from '../src/building-pool/builder-b-hearths/session33-bearing.mjs';
import {getHearthsSession34BearingSuccessors} from '../src/building-pool/builder-b-hearths/session34-bearing.mjs';
import {getHearthsSession35BearingSuccessors} from '../src/building-pool/builder-b-hearths/session35-bearing.mjs';
import {getHearthsSession36BearingSuccessors} from '../src/building-pool/builder-b-hearths/session36-bearing.mjs';
import {getHearthsSession37BearingSuccessors} from '../src/building-pool/builder-b-hearths/session37-bearing.mjs';
const points=(b,t=0)=>{let a=b.placements.filter(p=>p.role==='foundation').map(p=>{let [x,,z]=p.at;if(t&1)x=-x;if(t&2)[x,z]=[z,x];if(t&4)z=-z;return[x,z]});let mx=Math.min(...a.map(p=>p[0])),mz=Math.min(...a.map(p=>p[1]));return new Set(a.map(([x,z])=>(x-mx)+','+(z-mz)))};
const iou=(a,b)=>{let n=0;for(let p of a)if(b.has(p))n++;return n/(a.size+b.size-n||1)};
const sil=b=>{let {width:w,depth:d}=b.footprint,foot=new Set(b.placements.filter(p=>p.role==='foundation').map(p=>p.at[0]+','+p.at[2])),s=new Set;for(let x=0;x<16;x++)for(let z=0;z<16;z++)if(foot.has(Math.floor((x+.5)*w/16)+','+Math.floor((z+.5)*d/16)))s.add(x+','+z);return s};
const part=(b,eff=false)=>new Set(b.placements.filter(p=>(p.role==='partition'||(eff&&p.role==='support'))&&p.at[1]===1).map(p=>Math.floor(16*p.at[0]/b.footprint.width)+','+Math.floor(16*p.at[2]/b.footprint.depth)));









const originals=()=>[...getHearthsSession20Services(),...getHearthsSession21Services(),...getHearthsSession22Services(),...getHearthsSession23Services(),...getHearthsSession24Services(),...getHearthsSession25Services(),...getHearthsSession26Services(),...getHearthsSession28Services(),...getHearthsSession29Services(),...getHearthsSession30Services(),...getHearthsSession31Services(),...getHearthsSession32Services(),...getHearthsSession33Services(),...getHearthsSession34Services(),...getHearthsSession35Services(),...getHearthsSession36Services(),...getHearthsSession37Services()];
test('S37 65 incremental original sibling pairs',()=>{const bs=originals();let n=0;for(let i=32;i<34;i++)for(let j=0;j<i;j++){const b=bs[i],a=bs[j];assert.notEqual(b.id,a.id);assert.ok(Math.max(...Array.from({length:8},(_,t)=>iou(points(b,t),points(a))))<.89);assert.ok(iou(sil(b),sil(a))<.975);assert.ok(iou(part(b),part(a))<.88);n++;}assert.equal(n,65);});
test('S37 285 changed effective or new sibling pairs',()=>{const bs=originals(),changed=new Set();for(const s of [...getHearthsSession25BearingSuccessors(),...getHearthsSession26BearingSuccessors(),...getHearthsSession27BearingSuccessors(),...getHearthsSession28BearingSuccessors(),...getHearthsSession29BearingSuccessors(),...getHearthsSession30BearingSuccessors(),...getHearthsSession31BearingSuccessors(),...getHearthsSession32BearingSuccessors(),...getHearthsSession33BearingSuccessors(),...getHearthsSession34BearingSuccessors(),...getHearthsSession35BearingSuccessors(),...getHearthsSession36BearingSuccessors()])bs[bs.findIndex(b=>b.id===s.id)]=s.effective;for(const s of getHearthsSession37BearingSuccessors()){bs[bs.findIndex(b=>b.id===s.id)]=s.effective;changed.add(s.id);}let n=0;for(let i=0;i<34;i++)for(let j=0;j<i;j++){if(!changed.has(bs[i].id)&&!changed.has(bs[j].id)&&i<32)continue;assert.notEqual(bs[i].id,bs[j].id);assert.ok(iou(part(bs[i],true),part(bs[j],true))<.88);n++;}assert.equal(n,285);});
