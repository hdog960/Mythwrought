import test from 'node:test';import assert from 'node:assert/strict';import {verifyInteriorOwnerAgreement as v} from './helpers/civ-material-strict-interior-visual.mjs';const rows=[{at:[0,0,-23]},{at:[1,0,-23]},{at:[5,0,2]},{at:[2,0,0]},{at:[3,0,-1]},{at:[4,0,-23]},{at:[4,0,2]}],ownerAt=x=>['back','back','spanning','edge','mixed','front'][x],a={eye:[0,0,0],forward:[0,0,1]},b={eye:[0,.009,0],forward:[0,0,1]},run=(p,o,cam=b)=>v(rows,p,o,a,cam,ownerAt);
test('same exact list retains prior behavior',()=>assert.deepEqual(run(['back'],['back']),{exact:true,behindBoth:[]}));
test('unknown owner is never accepted',()=>assert.throws(()=>run(['unknown'],[])));
test('rear fringe both cameras accepted only with every cell behind',()=>assert.deepEqual(run(['back'],[]),{exact:false,behindBoth:['back']}));
test('actual extra rear fringe is symmetric',()=>assert.deepEqual(run([],['back']),{exact:false,behindBoth:['back']}));
test('mixed source owner with any physical cell in front fails',()=>assert.throws(()=>run(['mixed'],[])));
test('any positive depth or camera-plane crossing fails',()=>assert.throws(()=>run(['edge'],[])));
test('camera turn makes old rear owner potentially visible and fails',()=>assert.throws(()=>run(['back'],[],{eye:[0,0,0],forward:[0,0,-1]})));
