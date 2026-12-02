import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderCSession21RoofSuccessors} from '../src/building-pool/builder-c-bastions/session21-roof-support.mjs';
import {getBuilderCSession17RoofSuccessors} from '../src/building-pool/builder-c-bastions/session17-roof-support.mjs';
import {getBuilderCSession18Commerce} from '../src/building-pool/builder-c-bastions/session18-commerce.mjs';
import {getBuilderCSession20Commerce} from '../src/building-pool/builder-c-bastions/session20-commerce.mjs';
import {getBuilderCSession21Commerce} from '../src/building-pool/builder-c-bastions/session21-commerce.mjs';
import {getBuilderCSession22Commerce} from '../src/building-pool/builder-c-bastions/session22-commerce.mjs';
import {getBuilderCSession22Moonvine} from '../src/building-pool/builder-c-bastions/session22-moonvine.mjs';
import {getBuilderCSession23Commerce} from '../src/building-pool/builder-c-bastions/session23-commerce.mjs';
import {occupiedD4} from '../src/building-pool/builder-c-bastions/session12-d4.mjs';
export function s23LaterSiblingPairs(){const later=[...getBuilderCSession21RoofSuccessors(),getBuilderCSession17RoofSuccessors()[1],...getBuilderCSession18Commerce(),...getBuilderCSession20Commerce(),...getBuilderCSession21Commerce()],s22=[...getBuilderCSession22Commerce(),getBuilderCSession22Moonvine()],fresh=getBuilderCSession23Commerce();if(new Set([...later,...s22,...fresh].map(x=>x.id)).size!==15)throw Error('effective sibling census');const pairs=[...s22.flatMap(a=>later.map(b=>[a,b])),...fresh.flatMap(a=>[...later,...s22].map(b=>[a,b])),[fresh[0],fresh[1]]];return pairs.map(([a,b])=>({a:a.id,b:b.id,score:occupiedD4(a,b)}));}
test('S22 and S23 new or changed candidates against later effective siblings',()=>{const pairs=s23LaterSiblingPairs();assert.equal(pairs.length,57);for(const p of pairs)assert.ok(p.score<.85,p.a+' '+p.b+' '+p.score);});
