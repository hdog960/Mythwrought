import assert from 'node:assert/strict';import {predictSnappedRaster} from '../src/age-of-integration/aw-independent-snapped-raster.mjs';
const tri=(...p)=>p.flatMap(([x,y,z=0,w=1])=>[x,y,z,w]);const a=tri([-1,-1],[1,-1],[1,1]),b=tri([-1,-1],[1,1],[-1,1]),m=predictSnappedRaster([...a,...b],8,4);
assert.equal(m.winner.filter(Boolean).length,64);assert.equal(m.stats.fragments,64);assert.ok(m.stats.edgeSamples>0);assert.equal(m.stats.tieSamples,0);
const dup=predictSnappedRaster([...a,...a],8,4);assert.ok(dup.stats.tieSamples>0);assert.ok(dup.winner.every(x=>x===0||x===1));
const near=tri([-1,-1,-2],[1,-1,0],[0,1,0]),n=predictSnappedRaster(near,8,4,{sideClip:true});assert.equal(n.stats.clippedPrimitives,1);assert.ok(n.winner.some(Boolean));assert.ok(n.depth.every(z=>z>=0&&z<=1));
const far=tri([-1,-1,2],[1,-1,2],[0,1,2]);assert.ok(predictSnappedRaster(far,8,4).winner.every(x=>!x));
assert.throws(()=>predictSnappedRaster(a,129,4));assert.throws(()=>predictSnappedRaster([...a,NaN],8,4));console.log('S106 fixed raster controls PASS');