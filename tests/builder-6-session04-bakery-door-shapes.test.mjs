import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {getBuilder6Session02Originals,SPECS} from '../src/building-pool/builder-6/session02-bakeries.mjs';
import * as p2 from '../src/builder-assets/pack2.mjs';
import {planBuilderCExteriorDoorOverlay} from '../src/building-pool/builder-c-bastions/session6-exterior-doors.mjs';
import {planInteriorPairs} from '../src/building-pool/builder-c-bastions/session7-interior-doors.mjs';
import {extractDoorShapes} from '../src/building-pool/builder-6/static-door-shapes.mjs';
test('exact bakery static door shape extraction',()=>assert.deepEqual(extractDoorShapes(getBuilder6Session02Originals(),SPECS,p2,planBuilderCExteriorDoorOverlay,planInteriorPairs),JSON.parse(readFileSync(new URL('../docs/building-pool/builder-6/session04-bakery-door-shapes.json',import.meta.url),'utf8')).results));
