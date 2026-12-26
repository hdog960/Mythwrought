// Read-only developer controls. No builder, world generation or browser needed.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {freshRegions,confirmFreshSite} from './prestige-fresh-regions.mjs';

const forest=list=>freshRegions(list,'village','enchanted-forest');
for(const [name,digest] of [
  ['a3','c9fad49fefffe2d2469836346db4aa1a9aa1e59c581bdbc612bd7c7831b4f58b'],
  ['b','33bf4bef6a99f7ad003da4d4abe3af2610683e3f5172fbef3e0161c0cb6e503a']]){
  test('Forest #525 '+name+' remains eligible with its actual native descriptor',()=>{
    const raw=readFileSync(new URL('../../docs/developer-checkpoints/evidence/2026-12-25/palace-forest-small-catalog-525/'+name+'/native.json',import.meta.url));
    assert.equal(createHash('sha256').update(raw).digest('hex'),digest);
    const {site,results:[row]}=JSON.parse(raw);
    assert.equal(row.sourceVersion,'a9a172099fcc56505eb4349e0efb37f0a86f28edd9878aeea25c4293ce716552');
    assert.equal(row.state,'native-placement');
    const key=site.id.slice('civ:surface-v1:'.length);
    const result=forest(['180:-3:-7','167826651:9:8',key]);
    assert.deepEqual(result.checks.map(c=>[c.actual,c.primary,c.reason]),[
      ['town','snow','wrong-class'],['village','mountain','wrong-biome'],['village','enchanted-forest',null]]);
    confirmFreshSite(result,site);
    for(const wrong of [null,{...site,id:'other'},{...site,classification:'town'},{...site,biome:'desert'}])
      assert.throws(()=>confirmFreshSite(result,wrong),/Native discovery/);
    if(name==='b')assert.deepEqual(site.center,[1087,6,-1163]);
  });
}
test('strict list bound, canonical unique signed seeds and region coordinates',()=>{
  const key='2131249359:7:9';
  for(const bad of [[],[key,key],[key,'1:2:3','2:3:4','3:4:5'],['1:01:0'],['1:2:-0'],['1:2:3:4'],
    ['2147483648:1:1'],['1:0:-1000001'],['1:0.5:0'],['1::0']])assert.throws(()=>forest(bad));
  assert.equal(forest(['180:-3:-7','167826651:9:8']).selected,null);
  assert.equal(forest([key,'1417612859:1:-2']).selected.seed,2131249359);
});
test('Village, Town, City are not interchangeable and legitimate mountain alternatives survive',()=>{
  assert.equal(freshRegions(['42:-9:-10'],'village','desert').selected,null);
  assert.equal(freshRegions(['42:-9:-10'],'city','desert').selected.actual,'city');
  assert.equal(freshRegions(['-2026:0:10'],'town','mountain').selected.actual,'town');
  assert.equal(freshRegions(['9502:-4:-10'],'city','mountain').selected.actual,'city');
});
