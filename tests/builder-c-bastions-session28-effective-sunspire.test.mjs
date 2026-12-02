import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderCSession18Sunspire} from '../src/building-pool/builder-c-bastions/session18-sunspire.mjs';
import {occupiedD4} from '../src/building-pool/builder-c-bastions/session12-d4.mjs';
import {getBuilderCSession25Commerce} from '../src/building-pool/builder-c-bastions/session25-commerce.mjs';
import {getBuilderCSession26Commerce} from '../src/building-pool/builder-c-bastions/session26-commerce.mjs';
import {getBuilderCSession27Commerce} from '../src/building-pool/builder-c-bastions/session27-commerce.mjs';
import {getBuilderCSession28Commerce} from '../src/building-pool/builder-c-bastions/session28-commerce.mjs';
test('S25–28 actual effective Sunspire D4 differentiation',()=>{const b=getBuilderCSession18Sunspire();const rows=[...getBuilderCSession25Commerce(),...getBuilderCSession26Commerce(),...getBuilderCSession27Commerce(),...getBuilderCSession28Commerce()];for(const a of rows)assert.ok(occupiedD4(a,b)<.85,a.id);});
