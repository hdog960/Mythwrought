import {resolveManualFivePackAsset} from 'file:///D:/MW-CIV-Bank-Dispatcher-Private-q1659/stage-q1665/src/builder-assets/manual-five-pack.mjs'
import {pack5TerrainVertices} from 'file:///D:/MW-CIV-Bank-Dispatcher-Private-q1659/stage-q1665/src/pack5-integration/terrain-buffer.mjs'
import {placeVillageTrade} from 'file:///D:/MW-CIV-Bank-Dispatcher-Private-q1659/stage-q1665/src/civilization/trade-materializer.mjs'
import {runtimeMeshKey} from 'file:///D:/MW-CIV-Bank-Dispatcher-Private-q1659/stage-q1665/src/world-height.mjs'
import {resolvePack5BuilderAsset} from 'file:///D:/MW-CIV-Bank-Dispatcher-Private-q1659/stage-q1665/src/pack5-integration/catalog.mjs'
import {orientedParts} from 'file:///D:/MW-CIV-Bank-Dispatcher-Private-q1659/stage-q1665/src/block-packs/pack-5/fixture.mjs'
import {verify} from './current-graph-q1684.mjs'
import {DatabaseSync} from 'node:sqlite'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {openM2World,planM2WorldChoice,saveM2World} from 'file:///D:/MW-CIV-Bank-Dispatcher-Private-q1659/stage-q1665/src/manual-biomes/m2-runtime-bridge.mjs'
import {openManual14ExpandedStore,fingerprintManual14Rows,prepareManual14Expansion,manual14ExpandedKeys} from 'file:///D:/MW-CIV-Bank-Dispatcher-Private-q1659/stage-q1665/src/builder-assets/manual14-expanded-store.mjs'
import {openManual14ConstructionWorldStorage} from 'file:///D:/MW-CIV-Bank-Dispatcher-Private-q1659/stage-q1665/src/civilization/manual14-construction-world-storage.mjs'
import {resolveOriginalManual14Construction} from 'file:///D:/MW-CIV-Bank-Dispatcher-Private-q1659/stage-q1665/src/civilization/manual14-expanded-world.mjs'
import {sourceLocalFixtureMount,sourceLocalProfile} from 'file:///D:/MW-CIV-Bank-Dispatcher-Private-q1659/stage-q1665/src/civilization/combined-source-local-registry.mjs'
import {mountSettlementConstruction} from 'file:///D:/MW-CIV-Bank-Dispatcher-Private-q1659/stage-q1665/src/civilization/settlement-materializer.mjs'
import {originalInstitutionPlacement} from 'file:///D:/MW-CIV-Bank-Dispatcher-Private-q1659/stage-q1665/src/civilization/original-institution.mjs'
import {placeHouse} from 'file:///D:/MW-CIV-Bank-Dispatcher-Private-q1659/stage-q1665/src/civilization/hearth-materializer.mjs'
import {meshManual14Chunk,manual14ChunkKey} from 'file:///D:/MW-CIV-Bank-Dispatcher-Private-q1659/stage-q1665/src/builder-assets/manual14-mesh.mjs'
import {meshChunk,BLOCK} from 'file:///D:/MW-CIV-Bank-Dispatcher-Private-q1659/stage-q1665/src/voxel.mjs'
import {composeTerrainMesh} from 'file:///D:/MW-CIV-Bank-Dispatcher-Private-q1659/stage-q1665/src/terrain-mesh-composition.mjs'
import {buildReviewedHearthOverlay} from 'file:///D:/MW-CIV-Bank-Dispatcher-Private-q1659/stage-q1665/src/civilization/reviewed-hearth-overlay.mjs'
import {buildHearthsDoorSuccessor} from 'file:///D:/MW-CIV-Bank-Dispatcher-Private-q1659/stage-q1665/assets/civilization/seed42/catalog-runtime.mjs'
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
const bytes=v=>createHash('sha256').update(v).digest('hex')
function storage(file){
 const db=new DatabaseSync(file)
 db.exec('PRAGMA synchronous=FULL; CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY,v TEXT NOT NULL)')
 const get=db.prepare('SELECT v FROM kv WHERE k=?'),put=db.prepare('INSERT OR REPLACE INTO kv VALUES (?,?)'),del=db.prepare('DELETE FROM kv WHERE k=?')
 const all=()=>db.prepare('SELECT k,v FROM kv ORDER BY k').all().map(({k,v})=>[k,v])
 return {get length(){return all().length},key:j=>all()[j]?.[0]??null,getItem:k=>get.get(k)?.v??null,setItem:(k,v)=>put.run(k,String(v)),removeItem:k=>del.run(k),all,close:()=>db.close()}
}
const choice=planM2WorldChoice('168303'),scope={seed:choice.seed,generator:'mythwrought-world-ascension-v120',hasWriteAuthority:()=>true}
const keys=manual14ExpandedKeys(scope.seed)
const mode=process.argv[2]
async function run(i){
 const path='D:/MW-CIV-Scout3-Integrated-q1684-Independent/window-only-q1684-private/warm-reconstruction-q1685/'+i+'/',src='D:/MW-CIV-Scout3-Integrated-q1684-Independent/native/'+i+'/'
 fs.mkdirSync(path,{recursive:true})
 const read=(n,dir=src)=>JSON.parse(fs.readFileSync(dir+n+'.json')),write=(n,x)=>fs.writeFileSync(path+n+'.json',JSON.stringify(x))
 const b=read('after'),c=read('after-contract'),v=hash(b)
 assert.equal(c.sourceVersion,v)
 const proven=JSON.parse(fs.readFileSync('D:/MW-CIV-Scout3-Integrated-q1684-Independent/window-only-q1684-private/current-mounted-'+i+'.json')),origin=proven.actualHistoricalPrivateControlOrigin,at=a=>a.map((x,k)=>x+origin[k])
 const plan={canonicalId:b.id,sourceVersion:v,origin,turns:0,foundation:[],foundationCells:0}
 const profile=sourceLocalProfile(plan)
 const catalog={get:id=>id===b.id?{sourceVersion:v,placement:c,settlements:[profile.site]}:null,async loadBlueprint(id,{version,settlement}){assert.equal(version,v);assert.equal(settlement,profile.site);assert.equal(id,b.id);return read('after')}}
 const resolveSource=s=>resolveOriginalManual14Construction(catalog,s)
 const opts={...scope,resolveSource}
 const file=mode==='guard'?path+'guard-'+process.pid+'.sqlite':path+'stock.sqlite'
 if(mode==='warm'&&fs.existsSync(file))fs.renameSync(file,path+'prior-run.sqlite')
 if(mode==="empty"){fs.copyFileSync(path+"prior.sqlite",path+"restore.tmp");fs.renameSync(path+"restore.tmp",file)}
 const db=storage(file)
 if(mode==="guard")for(const [k,x] of read("serialized",path))db.setItem(k,x)
 try{
 if(mode==='warm'){
  const converted=await prepareManual14Expansion(db,opts)
  for(const name of ['fence','previousGood','primary'])db.setItem(keys[name],converted.staged[name])
  write("initial",db.all());fs.copyFileSync(file,path+"prior.sqlite")
 }
 const store=await openManual14ExpandedStore(db,opts)
 assert.equal(store.state,'current',store.reason)
 const port=openManual14ConstructionWorldStorage(db,{...scope,constructionFence:db.getItem(keys.fence),manual14(){const {primary,previousGood}=store.currentImages();return [primary,previousGood]}})
 const {world}=openM2World(port,choice)
 let overlay
 if(b.voxels){
  const overrides=new Map((b.nativeMaterialOverrides??[]).map(p=>[String(p.at),p.asset]))
  overlay={staticPlacements:b.voxels.map(p=>{
    const a=[p.x,p.y,p.z],asset=overrides.get(String(a))??p.material
    return {at:a,asset,orientation:p.orientation??0,role:p.kind==='decor'?'fixture':p.kind}
  }),doors:b.openings.filter(p=>p.type==='entrance').map(({x,y,z})=>({cells:[[x,y,z],[x,y+1,z]]}))}
 }else if(b.cells)overlay=originalInstitutionPlacement(b,v).overlay
 else {
  let review={}
  if(i==='7'){const {doors,original}=read('doors');assert.equal(hash(original),b.insetGlazing.prior);review={doorOverlays:{[b.id]:doors}}}
  overlay=buildReviewedHearthOverlay(b,v,review,buildHearthsDoorSuccessor)
 }
 const roof=overlay.staticPlacements.filter(p=>p.asset.startsWith('pack3:'))
 const baseRows=overlay.staticPlacements.filter(p=>p.asset.startsWith('live:'))
 let preparedOriginal
 if(mode==='warm'){
  const s={canonicalId:b.id,sourceVersion:v,origin,turns:0,count:profile.rows,recipeSha256:profile.recipe}
  const {rows}=await resolveSource(s)
  s.rowsSha256=await fingerprintManual14Rows(rows,s)
  preparedOriginal=await store.prepare({sources:[s],pages:[]})
 }
 let fault=false,activated=false
 const layers=mountSettlementConstruction(world,port,{allowCompactPack1:!!b.voxels,expandedManual14Store:store,preparedOriginal,includePack3:roof.length>0,rebuildManual14(){
  if(fault){fault=false;activated=true;assert(world.manual14Layer.size()>0);throw Error('controlled rebuild failure')}
 }})
 const manual=layers.manual14,layer=manual.layer
 if(mode==='empty'){
  assert.deepEqual(db.all(),read('initial',path));assert.equal(layer.size(),0);assert.equal(world.edits.size,0);assert.equal(world.pack2Snapshot().cells.length,0);assert(!layers.pack3?.runtime.size());write('restored',{hash:hash(db.all()),pid:process.pid});return
 }
 if(mode==='warm'){
  if(b.voxels)placeVillageTrade(world,layers,b,{plan,approachFill:[]},at)
  else placeHouse(world,layers,overlay,plan,at,[])
  assert(sourceLocalFixtureMount(world,manual.snapshot()))
  const saved=saveM2World(port,world,{select:false,includeReadback:true})
  assert(saved.ok,saved.reason)
 }
 assert.equal(store.revision,1)
 assert.equal(layer.size(),profile.rows)
 for(const p of baseRows)assert.equal(world.get(...at(p.at)),BLOCK[p.asset.slice(5).toUpperCase()])
 for(const p of roof)assert.equal(world.pack3Runtime.get(at(p.at)).asset,p.asset)
 for(const d of overlay.doors)for(const a of d.cells)assert(world.getPack2State(...at(a))?.open)
 assert(sourceLocalFixtureMount(world,manual.snapshot()))
 const legs=b.insetGlazing.legs??[]
 for(const l of legs)assert.equal(world.pack5Layer.remove(at(l.at)),false)
 if(mode==='guard'){
  const receipts=[],upper=new Map(),f=world.pack5Layer
  const snapshot=f.snapshot()
  for(const w of b.insetGlazing.windows){
   const r=layer.get(at(w.at)),original={...r,sillFeet:undefined,sillProfile:undefined}
   const part=row=>meshManual14Chunk({world,entries:()=>[row]},...manual14ChunkKey(row.at).split(',').map(Number))
   const older=part(original),after=part(r)
   assert(older.transparent.length>0)
   assert.deepEqual(older.transparent,after.transparent)
   assert.equal(after.opaque.length,r.sillFeet.length*36*9)
   const stock=resolveManualFivePackAsset(r.asset,{orientation:r.orientation})
   for(const k of ['visibleBoxes','collisionBoxes','selectionBoxes']){
    assert.deepEqual(r.shape[k].slice(0,-r.sillFeet.length),stock[k])
    assert.deepEqual(r.shape[k].slice(-r.sillFeet.length),r.sillFeet)
   }
   for(const [j,rail] of r.sillFeet.entries()){
    for(let k=0;k<3;k++){
     const v=Array.from({length:36},(_,n)=>after.opaque[(j*36+n)*9+k])
     assert(Math.abs(Math.min(...v)-r.at[k]-rail[k])<.00001&&Math.abs(Math.max(...v)-r.at[k]-rail[k+3])<.00001)
    }
   }
   receipts.push([w.at,bytes(older.transparent),bytes(after.opaque),hash(r.shape.collisionBoxes)])
  }
  for(const row of snapshot.entries.toSorted((a,b)=>a.slice(0,3).join().localeCompare(b.slice(0,3).join()))){
   const a=row.slice(0,3),key=runtimeMeshKey(...manual14ChunkKey(a).split(',').map(Number))
   const packed=pack5TerrainVertices(f.meshAt(a))
   if(!upper.has(key))upper.set(key,[])
   upper.get(key).push(...packed)
  }
  const checks=[]
  for(const [key,data] of upper){
   const dense=f.upperSection(key).dense
   assert.equal(bytes(dense),bytes(new Float32Array(data)))
   checks.push([key,bytes(dense)])
  }
  const before=db.all()
  if(legs.length){
   assert.equal(snapshot.entries.length,legs.length)
   const altered=structuredClone(snapshot)
   altered.entries[0][4]=(altered.entries[0][4]+1)%4
   assert.throws(()=>f.restore(altered))
   assert.deepEqual(f.snapshot(),snapshot)
   f.restore({...snapshot,entries:snapshot.entries.slice(1)})
   assert.throws(()=>sourceLocalFixtureMount(world,manual.snapshot()))
   f.restore(snapshot)
   assert(sourceLocalFixtureMount(world,manual.snapshot()))
   assert.deepEqual(f.snapshot(),snapshot)
   for(const [key,digest] of checks)assert.equal(bytes(f.upperSection(key).dense),digest)
  }
  await assert.rejects(profile.bind(read('before'),c,plan))
  await assert.rejects(profile.bind(b,read('before-contract'),plan))
  assert.deepEqual(db.all(),before)
  write('guard',{verified:hash(db.all()),windowMeshes:receipts,pack5:checks,ownerNegatives:legs.length?2:0})
  return
 }
 const w=b.insetGlazing.windows[0]
 const reject=manual.remove(at(w.at));assert(!reject.ok&&/protected/.test(reject.reason),reject.reason)
 const sections=[...new Set(overlay.staticPlacements.map(p=>manual14ChunkKey(at(p.at))))].sort()
 function measure(){
  const rendered=[],collision=[]
  for(const name of sections){
   const args=name.split(',').map(Number),fit=meshManual14Chunk(layer,...args)
   const geom=composeTerrainMesh(meshChunk(world,...args),world.pack3Runtime,fit.opaque,world.pack5Layer?.upperSection(runtimeMeshKey(...args))?.dense??null,...args,fit.packedOpaque,fit.indexedOpaque,{reuseSurfaceSource:true,retainedTransparent:fit.indexedTransparent??fit.transparent})
   const summarize=x=>ArrayBuffer.isView(x)?bytes(x):Array.isArray(x)?x.map(summarize):x&&typeof x==='object'?Object.fromEntries(Object.entries(x).map(([k,v])=>[k,summarize(v)])):x
   rendered.push([name,hash(summarize(geom)),hash(summarize(fit))])
  }
  for(const p of overlay.staticPlacements.filter(p=>p.asset.startsWith('pack4:'))){
   const a=at(p.at),r=layer.get(a);assert.equal(r.asset,p.asset)
   const shape=layer.readShape(...a,'collision')
   assert.deepEqual(shape.boxes,r.shape.collisionBoxes)
   collision.push([a,shape.boxes])
   if(r.asset==='pack4:030'){
    const binding=b.insetGlazing.windows.find(w=>String(w.at)===String(p.at))
    assert.equal(r.sillFeet.length,4+(binding.jamb?.length??0))
    if(binding.jamb){
     const other=layer.get(at(binding.returnTo))
     for(const f of ['visibleBoxes','collisionBoxes','selectionBoxes']){
      for(const box of binding.jamb){
       assert(r.shape[f].some(x=>x[5]===box[2]&&Math.min(x[4],box[4])>Math.max(x[1],box[1])&&Math.min(x[3],box[3])>Math.max(x[0],box[0])))
       assert(other.shape[f].some(x=>x[2]===0&&x[0]===box[0]&&x[3]===box[3]&&x[1]<=box[1]&&x[4]>=box[4]))
      }
     }
    }
    for(const box of r.sillFeet){let center=a.map((n,j)=>n+(box[j]+box[j+3])/2);assert(layer.collision([...center.map(x=>x-.004),...center.map(x=>x+.004)]))}
    for(let x of r.supports)assert(layer.supportsLegacyCell(x))
   }
  }
  for(const l of legs){
   const a=at(l.at),f=world.pack5Layer,m=f.meshAt(a),{descriptor,mesh}=resolvePack5BuilderAsset(l.asset,l.variant)
   const stock=mesh(descriptor,{rotation:l.orientation})
   assert.deepEqual(stock.colors,m.colors);assert.deepEqual(stock.indices,m.indices)
   let moved=0
   for(let j=0;j<m.positions.length;j++){
    const leg=j%3===1&&stock.positions[j]===Math.fround(l.drop)
    if(leg)moved++
    assert.equal(m.positions[j],Math.fround(a[j%3]+(leg?0:stock.positions[j])))
   }
   assert(moved>0)
   const feet=orientedParts(descriptor,l.orientation)[0].collisionBoxes.filter(t=>t[1]===l.drop)
   assert.equal(feet.length,4)
   for(const t of feet){
    const point=[a[0]+(t[0]+t[3])/2,a[1]+.01,a[2]+(t[2]+t[5])/2]
    const box=[...point.map(x=>x-.004),...point.map(x=>x+.004)]
    assert(f.collidesPack5(box)&&f.collides(box))
   }
   const contact=[]
   for(let j=0;j<m.indices.length;j+=3){
    const pts=Array.from(m.indices.slice(j,j+3),k=>Array.from(m.positions.slice(3*k,3*k+3)))
    if(pts.every(v=>v[1]===a[1]))contact.push(pts.map(v=>[v[0]-a[0],v[2]-a[2]]))
   }
   for(const t of feet){
    const faces=contact.filter(f=>f.every(([x,z])=>x>=t[0]-1e-5&&x<=t[3]+1e-5&&z>=t[2]-1e-5&&z<=t[5]+1e-5))
    const area=faces.reduce((v,[[x,z],[u,w],[p,q]])=>v+Math.abs((u-x)*(q-z)-(w-z)*(p-x))/2,0)
    assert(area>0&&Math.abs(area-(t[3]-t[0])*(t[5]-t[2]))<3e-6)
   }
   assert(contact.length===8)
   collision.push([a,feet,contact,moved,bytes(m.positions),bytes(m.colors),bytes(m.indices)])
  }
  return {rendered,collision:hash(collision),roofs:hash(world.pack3Runtime?.serialize()??null),base:hash(world.save()),pack2:hash(world.pack2Snapshot()),store:hash(db.all())}
 }
 layers.validateUpperFurnishings()
 const result=measure()
 if(true){
  const placements=overlay.staticPlacements.filter(p=>!p.asset.startsWith('pack5:'))
  const local={world,get:a=>{const r=layer.get(at(a));return r&&{...r,supports:r.supports.map(x=>x.map((v,j)=>v-origin[j]))}}}
  const graph=verify({placements},local)
  if(mode==='warm'){const expected=read('receiver').graph;for(const k of ['draw','solid']){const {faces:actualFaces,...counts}=graph[k],{faces:archivedFaces,...expectedCounts}=expected[k];assert.deepEqual(counts,expectedCounts)}write('structure',{graph,legs,faceDigestsDifferentCoordinateFrame:true})}
  else assert.deepEqual(read('structure',path),{graph,legs})
 }
 const snap=db.all()
 const probe={asset:'pack4:057',numericId:170,at:at([0,1,0]),orientation:0}
 const testCell=baseRows.find(p=>p.role==='floor'||p.role==='foundation')
 const support=(baseRows.length?baseRows:overlay.staticPlacements.filter(p=>p.asset==="pack2:013")).find(p=>{let [x,y,z]=at(p.at);return world.get(x,y+1,z)===0&&!layer.get([x,y+1,z])&&!world.pack3Runtime?.get([x,y+1,z])&&!layer.supportsLegacyCell([x,y+1,z])})
 assert(support)
 probe.at=at(support.at);probe.at[1]++
 fault=true
 const failed=manual.placeMany([probe]);assert(!failed.ok&&activated&&/controlled rebuild failure/.test(failed.reason),failed.reason)
 assert.deepEqual(db.all(),snap);assert.equal(store.revision,1);assert.deepEqual(measure(),result)
 assert.equal(layer.get(probe.at),null)
 if(mode==='cold')assert.deepEqual(result,read('warm',path).result)
 if(mode==='warm'){const archive=read('warm','D:/MW-CIV-Scout3-Integrated-q1684-Independent/disk/'+i+'/');assert.deepEqual(result,archive.result);assert.deepEqual(db.all(),read('serialized','D:/MW-CIV-Scout3-Integrated-q1684-Independent/disk/'+i+'/'));}
 write(mode,{i,id:b.id,v,pid:process.pid,revision:store.revision,rollback:true,protected:true,sections:sections.length,doors:overlay.doors.length,windows:b.insetGlazing.windows.length,result})
 if(mode==='cold')write('serialized',db.all())
 }finally{db.close()}
}
for(const i of process.argv.slice(3))try{await run(i);console.log(mode,i,'PASS')}catch(e){console.log(i,e.stack.slice(0,900));process.exitCode=1}
