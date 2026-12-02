import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderCSession22Moonvine} from '../src/building-pool/builder-c-bastions/session22-moonvine.mjs';
import {occupiedD4} from '../src/building-pool/builder-c-bastions/session12-d4.mjs';
import {getBuilderCSession24Commerce} from '../src/building-pool/builder-c-bastions/session24-commerce.mjs';
import {getBuilderCSession25Commerce} from '../src/building-pool/builder-c-bastions/session25-commerce.mjs';
import {getBuilderCSession26Commerce} from '../src/building-pool/builder-c-bastions/session26-commerce.mjs';
import {getBuilderCSession27Commerce} from '../src/building-pool/builder-c-bastions/session27-commerce.mjs';
test('S24–27 actual effective Moonvine D4 differentiation',()=>{const b=getBuilderCSession22Moonvine();const rows=[...getBuilderCSession24Commerce(),...getBuilderCSession25Commerce(),...getBuilderCSession26Commerce(),...getBuilderCSession27Commerce()];for(const a of rows)assert.ok(occupiedD4(a,b)<.85,a.id);});
