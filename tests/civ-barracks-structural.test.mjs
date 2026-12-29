import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {originalModuleStaticPlacements} from '../src/civilization/settlement-materializer.mjs';
import {smallBarracksIds, smallBarracksSurfaces} from '../src/civilization/small-barracks-sources.mjs';
import {deriveGuardPost} from '../src/civilization/barracks-guard-post.mjs';
import {requireNewAlphaBuilding} from '../src/civilization/alpha-building-scope.mjs';
import {resolveHearthCell} from '../src/civilization/hearth-materializer.mjs';

const repairs = {
  'desert-medium-1':[3613,0,80],
  'snow-medium-1':[2979,0,64],
  'snow-medium-2':[3317,0,59],
  'temperate-medium-2':[4253,0,67],
  'enchanted-forest-medium-1':[4476,0,69],
  'enchanted-forest-medium-2':[5338,3178,0], 'mountain-medium-2':[4145,0,76],
  'desert-small-1':[936,0,0], 'desert-small-2':[1924,0,0],
  'enchanted-forest-small-1':[1194,1052,0], 'enchanted-forest-small-2':[2535,1745,0],
  'mountain-small-1':[1327,0,0], 'mountain-small-2':[2545,0,0],
  'temperate-small-2':[1299,0,54], 'temperate-medium-1':[1519,0,70],
};
assert.equal(smallBarracksIds.length, Object.keys(repairs).length);
for (const [slug, expected] of Object.entries(repairs)) {
  const bytes = gunzipSync(readFileSync(new URL('./fixtures/barracks/'+slug+'.json.gz', import.meta.url)));
  const version = createHash('sha256').update(bytes).digest('hex'), b = JSON.parse(bytes);
  test(slug+' preserves the exact Alpha shell, entrance, guard course and exposed tiles', () => {
    requireNewAlphaBuilding({canonicalId:b.id, sourceVersion:version});
    assert.ok(smallBarracksIds.includes(b.id));
    const source = b.modules.flatMap(m=>m.cells.map(c=>({role:m.role, at:c.slice(0,3), asset:c[3]})));
    const cells = originalModuleStaticPlacements(b, version);
    const lookup = new Map(cells.map(c=>[c.at.join(),c]));
    assert.equal(lookup.size, source.length);
    assert.equal(cells.length, source.length);
    const changes = [0,0,0];
    const timber = ['enchanted-forest-small-2','enchanted-forest-medium-2'].includes(slug) ? 'builtin:wood' : 'pack2:013';
    for (const [i,p] of cells.entries()) {
      const prior = source[i], [x,y,z] = p.at;
      assert.deepEqual(p.at, prior.at);
      assert.equal(p.originalAsset ?? p.asset, prior.asset);
      const above = lookup.get([x,y+1,z].join());
      if (prior.asset.startsWith('pack3:')) {
        assert(['roof','source-bearing-roof-mass'].includes(prior.role));
        if (above) {assert.equal(p.asset, timber); changes[0]++;}
        else assert.equal(p.asset,prior.asset);
      } else if (prior.asset === 'pack2:015') {
        if (['wall','room-bulkhead'].includes(prior.role)) {
          if (p.asset === timber) changes[1]++;
          else {
            assert.equal(p.asset,prior.asset);
            for (const dx of [-1,1]) {
              let span=1;
              while (span<=3 && lookup.get([x+dx*span,y,z].join())?.asset==='pack2:015') span++;
              assert.equal(lookup.get([x+dx*span,y,z].join())?.asset,timber);
            }
          }
        } else {
          assert(['regional-eave-pier','roof-watch-spur'].includes(prior.role));
          assert.equal(p.asset, 'pack2:022'); changes[2]++;
        }
      } else assert.equal(p.asset, prior.asset);
      if (p.originalAsset && p.asset!=='builtin:wood') {
        const shape=resolveHearthCell(p);
        for(const boxes of [shape.visibleBoxes,shape.collisionBoxes]){
          assert.equal(Math.min(...boxes.map(v=>v[1])),0);
          assert.equal(Math.max(...boxes.map(v=>v[4])),1);
        }
      }
    }
    assert.deepEqual(changes,expected);
    const [door] = b.openings;
    assert.deepEqual([door.id,door.facing,door.width,door.height],['main-guard-door','south',2,3]);
    const paths = deriveGuardPost(b).course.map(([x,y,z])=>[Math.floor(x),y,Math.floor(z)]);
    for (let n=0;n<door.width;n++) paths.push([door.x+n,door.y,door.z]);
    for (const [x,y,z] of paths) {
      const floor=lookup.get([x,y-1,z].join());
      assert(floor && !floor.originalAsset && !floor.variant);
      for(let i=0;i<3;i++) assert(!lookup.has([x,y+i,z].join()));
    }
    assert.equal(JSON.stringify(b), bytes.toString('utf8'));
  });
  test(slug+' rejects mismatched pins, moved seats, changed openings and route drift', () => {
    for (const v of [null,undefined,'0'.repeat(64)]) assert.equal(smallBarracksSurfaces(b,v),null);
    for (const mutation of [
      q=>q.modules.find(m=>m.role==='roof').cells[0][2]++,
      q=>q.modules.find(m=>m.role==='roof').cells.pop(),
      q=>q.modules.find(m=>m.role==='roof').cells[0][3]='pack2:013',
      q=>q.openings[0].width++,
      q=>q.envelope.depth++,
      q=>q.navigation.nodes[0].x++,
    ]) {
      const q=structuredClone(b);
      mutation(q);
      assert.throws(()=>originalModuleStaticPlacements(q,version),/Barracks source changed/);
    }
  });
}
