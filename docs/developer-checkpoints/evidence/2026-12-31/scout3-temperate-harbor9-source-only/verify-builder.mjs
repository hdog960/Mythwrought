import fs from 'node:fs'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const [builder,root,...ids]=process.argv.slice(2),sha=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex')
const imp=f=>import(pathToFileURL(path.resolve(builder,f)))
const {createTradeFixtureContract}=await imp('tools/building-pool/fixture-placement-contracts.mjs')
const {describePlacementSource}=await imp('src/building-pool/unified/placement-source.mjs')
const {createPlacementContract}=await imp('src/building-pool/unified/placement.mjs')
const git=(...args)=>execFileSync('git',['-C',builder,...args],{encoding:'utf8'}).trim()
assert.equal(git('rev-parse','HEAD'),'adcdef7351e4c18a0129c50624cad4f7889e828b')
for(const id of ids){
 const read=n=>JSON.parse(fs.readFileSync(path.join(root,id,n+'.json')))
 const p=read('pin'),b=read('before'),a=read('after')
 assert.equal(sha(b),p.previous);assert.equal(sha(a),p.sourceVersion)
 assert.equal(p.producerId,b.id);assert.equal(a.id,b.id)
 const ref=path.join(root,id,'producer.json')
 if(fs.existsSync(ref)){
  const o=read('producer');assert.equal(o.version,p.previous);assert.equal(o.canonicalId,p.canonicalId)
  assert.equal(git('rev-parse',o.sourceRef+':'+o.sourcePath),o.sourceBlob)
 }
 function typed(bb){
  const sourceVersion=sha(bb)
  if(bb.voxels)return createTradeFixtureContract(bb,{sourceVersion,turns:0,maxFoundationCells:bb.voxels.filter(t=>t.kind==='foundation').length*4})
  const {foundations,entrances}=describePlacementSource(bb,'roadmap-1b'),{width,height,depth}=bb.footprint
  return createPlacementContract({canonicalId:bb.id,sourceVersion,dimensions:[width,height,depth],foundations,entrances:entrances.map(({at})=>({at,facing:'north',road:true})),orientations:[0],surfaceKinds:[bb.biome==='enchanted-forest'?'enchanted':bb.biome],setbacks:1,maxFoundationDepth:4,maxFoundationCells:4*foundations.length,maxSurfaceRise:4})
 }
 const c=typed(b),d=typed(a)
 assert.deepEqual(c,read('before-contract'));assert.deepEqual(d,read('after-contract'))
 assert.equal(sha(c),p.oldContract);assert.equal(sha(d),p.placementContractSha256)
 assert.deepEqual({...c,sourceVersion:d.sourceVersion},d)
 console.log(id,'typed pair PASS',sha(d))
}
