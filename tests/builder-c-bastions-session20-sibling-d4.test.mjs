import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderCSession20Commerce} from '../src/building-pool/builder-c-bastions/session20-commerce.mjs';
import {getBuilderCSession18Commerce} from '../src/building-pool/builder-c-bastions/session18-commerce.mjs';
import {getBuilderCSession19RoofSuccessors} from '../src/building-pool/builder-c-bastions/session19-roof-support.mjs';
import {getBuilderCSession20RoofSuccessors} from '../src/building-pool/builder-c-bastions/session20-roof-support.mjs';
const orient=(b,t)=>{let xmin=Infinity,zmin=Infinity,arr=[];for(const v of b.voxels){let {x,z}=v;switch(t%4){case 1:[x,z]=[-z,x];break;case 2:x=-x;z=-z;break;case 3:[x,z]=[z,-x];break;}if(t>=4)x=-x;xmin=Math.min(xmin,x);zmin=Math.min(zmin,z);arr.push([x,v.y,z]);}return new Set(arr.map(([x,y,z])=>[x-xmin,y,z-zmin].join(',')));};
function closest(a,b){const one=orient(a,0);let best=0;for(let i=0;i<8;i++){const two=orient(b,i),small=one.size<two.size?one:two,big=small===one?two:one;let common=0;for(const x of small)if(big.has(x))common++;best=Math.max(best,common/(one.size+two.size-common));}return best;}
export function s20SiblingPairs(){const fresh=getBuilderCSession20Commerce(),effective=[...getBuilderCSession18Commerce(),getBuilderCSession19RoofSuccessors()[0],...getBuilderCSession20RoofSuccessors()];const pairs=[[fresh[0],fresh[1]],...fresh.flatMap(a=>effective.map(b=>[a,b]))];return pairs.map(([a,b])=>({a:a.id,b:b.id,score:closest(a,b)}));}
test('S20 originals against each other and five latest effective siblings',()=>{const pairs=s20SiblingPairs();assert.equal(pairs.length,11);for(const p of pairs)assert.ok(p.score<.85,p.a+' '+p.b+' '+p.score);});
