import test from 'node:test';
import assert from 'node:assert/strict';
import {veilreachProductionAppearance,veilreachSkyFog,veilreachSkyClipZ,veilreachProductionVP} from '../src/veilreach/native-volume-appearance.mjs';
test('production camera, sky fog and light inputs follow pinned upper-world equations',()=>{
 assert.equal(veilreachProductionAppearance(null),null);
 const a={skyLight:[.7,.8,.9],fog:[.2,.3,.4]},b=veilreachProductionAppearance(a);a.skyLight[0]=0;assert.equal(b.skyLight[0],.7);
 assert.throws(()=>veilreachProductionAppearance({skyLight:[1,1,NaN],fog:[0,0,0]}));
 assert.equal(veilreachSkyFog(55),0);assert.equal(veilreachSkyFog(257.5),.44);assert.equal(veilreachSkyFog(460),.88);
 assert.equal(veilreachSkyClipZ(68),1.0015*68-.1501);assert.equal(veilreachSkyClipZ(69),69-.0481);
 const eye=[10,20,30],forward=[0,0,1],right=[1,0,0],up=[0,1,0],m=veilreachProductionVP({eye,forward,right,up,aspect:2,tan:.5});
 const p=[12,22,40,1],c=Array.from({length:4},(_,i)=>m[i]*p[0]+m[i+4]*p[1]+m[i+8]*p[2]+m[i+12]);
 assert.ok(Math.abs(c[0]-2)<1e-6);assert.ok(Math.abs(c[1]-4)<1e-6);assert.ok(Math.abs(c[2]-veilreachSkyClipZ(10))<1e-5);assert.equal(c[3],10);
 assert.throws(()=>veilreachProductionVP({eye,forward,right,up,aspect:0,tan:1}));
});
