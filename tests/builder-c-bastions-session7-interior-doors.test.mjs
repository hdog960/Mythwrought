import test from 'node:test';
import assert from 'node:assert/strict';
import * as p2 from '../src/builder-assets/pack2.mjs';
import {planInteriorPairs,transitionPair} from '../src/building-pool/builder-c-bastions/session7-interior-doors.mjs';
import {getBuilderCSession04Commerce,SPECS as S4} from '../src/building-pool/builder-c-bastions/session4-commerce.mjs';
import {getBuilderCSession05Commerce,SPECS as S5} from '../src/building-pool/builder-c-bastions/session5-commerce.mjs';
import {getBuilderCSession06Commerce,SPECS as S6} from '../src/building-pool/builder-c-bastions/session6-commerce.mjs';
import {getBuilderCSession07Commerce,SPECS as S7} from '../src/building-pool/builder-c-bastions/session7-commerce.mjs';
test('S07 isolated interior pair states',()=>{let count=0;for(const [bs,ss] of [[getBuilderCSession04Commerce(),S4],[getBuilderCSession05Commerce(),S5],[getBuilderCSession06Commerce(),S6],[getBuilderCSession07Commerce(),S7]])for(let i=0;i<bs.length;i++){const q=planInteriorPairs(bs[i],ss[i],p2);for(const pair of q.pairs){count++;const s={open:true};const [x,y,z]=pair.center;const reject=transitionPair(pair,s,false,[[x-.28,y,z-.28,x+.28,y+1.78,z+.28]]);assert.equal(reject.ok,false);assert.equal(reject.state,s);const c=transitionPair(pair,s,false),o=transitionPair(pair,c.state,true);assert.ok(c.ok&&o.ok);assert.equal(o.state.panels.length,4);assert.ok(o.state.panels.every(p=>p.open));}}assert.equal(count,53);});
