import assert from'node:assert/strict';import{createHash}from'node:crypto';
import{verifyMaterialWorkshopPinned}from'./verify-material-workshop.mjs';
import{originalModuleStaticPlacements}from'../../src/civilization/settlement-materializer.mjs';
import{qualifyVisualViews}from'../../tests/helpers/civ-prestige-visual-views.mjs';
const digest=b=>createHash('sha256').update(b).digest('hex'),hex=/^[a-f0-9]{64}$/;
export async function verifyReviewedMaterialHistoricalPartners({entry,sites,proofs,readArtifact}){
 const partners=sites.filter(s=>s.scope.cohortOwnerPairSha256===undefined);assert(Array.isArray(proofs)&&proofs.length===partners.length&&typeof readArtifact==='function');
 const pins=new Set(),used=new Set();async function open(pin){assert.match(pin,hex);const raw=Buffer.from(await readArtifact(pin));assert.equal(digest(raw),pin,'Changed exact historical material evidence');pins.add(pin);return raw;}
 for(const site of partners){const scope=site.scope,proof=proofs.find(p=>p.site===scope.site&&p.canonicalId===entry.canonicalId&&p.sourceVersion===entry.sourceVersion);assert(proof&&!used.has(proof.site));used.add(proof.site);
  const files=new Map();for(const [name,pin]of Object.entries(proof.files)){assert(/^[A-Za-z0-9_.-]+$/.test(name));files.set(name,await open(pin));}
  const raw=name=>{const b=files.get(name);assert(b,'Missing exact historical archive file '+name);return b;},doc=name=>JSON.parse(raw(name));
  const base=await open(proof.historicalBaseManifestSha256),manifest=JSON.parse(base),sourceFiles=new Map();
  for(const [name,pin]of Object.entries(manifest.assets))if(name.startsWith('./src/')||name==='./assets/civilization/alpha-1515-scope.mjs'){const contents=Buffer.from(await readArtifact(pin));assert.equal(digest(contents),pin,'Historical stage source bytes changed '+name);sourceFiles.set(name,contents);}
  const stock=verifyMaterialWorkshopPinned(raw,base,(name,pin)=>{const b=sourceFiles.get(name);assert(b&&digest(b)===pin);return b;}),prior=JSON.parse(await open(proof.historicalStockVerifierResultSha256));assert.deepEqual(stock,prior,'Exact historical stock verifier result changed');
  const role=doc('report.json'),receipt=doc('job-ready-receipt.json'),pair=doc('pair.json'),source=doc('original-source.json');
  assert.deepEqual([stock.canonicalId,stock.sourceVersion,receipt.role,stock.scope.site,stock.scope.seed,stock.origin,scope.turns],[entry.canonicalId,entry.sourceVersion,entry.role,scope.site,scope.seed,scope.origin,0]);assert.deepEqual(role.expected,[scope.placementSha256,scope.pavingSha256]);assert.deepEqual([stock.reportSha256,stock.pairSha256,stock.manifestSha256,digest(raw('native.json'))],[proof.files['report.json'],proof.files['pair.json'],scope.runtimeDependenciesSha256,receipt.nativeSha256]);assert.deepEqual([site.evidence.road.artifactSha256,site.evidence.bearing.artifactSha256,site.evidence.gameplay.artifactSha256,site.evidence.settingsSave.artifactSha256,site.evidence.offlineRecovery.artifactSha256],[proof.files['pair.json'],proof.files['native.json'],proof.files['report.json'],proof.files['report.json'],proof.files['cold-audit.json']]);
  const visual=JSON.parse(await open(proof.visualReportSha256)),supplement=JSON.parse(await open(proof.visualRunReportSha256));await open(proof.visualManifestSha256);
  assert.deepEqual([visual.scope,visual.plot,visual.sourceVersion,visual.sourcePayloadSha256,visual.pairSha256,visual.nativeReportSha256,visual.manifestSha256,visual.visualOnly,visual.workdayReplayed,visual.saveInvoked,visual.tradeInvoked],[stock.scope,role.plot,entry.sourceVersion,entry.sourceVersion,stock.pairSha256,receipt.nativeSha256,proof.visualManifestSha256,true,false,false,false]);
  if(proof.visualRunReportSha256===proof.files['report.json']){
   // Warm source observation is a local visual-only suboperation of the exact original workday run.
   // The original stock receiver has already authenticated this complete role/Save/cold report.
   assert.deepEqual([role.verified,role.jobReady,role.admitted,role.sourceVisualReportSha256,proof.visualManifestSha256],[true,true,false,proof.visualReportSha256,scope.runtimeDependenciesSha256]);
   assert.equal(visual.schema,'mythwrought.shop-warm-exterior-candidate.v1');
  }else assert.deepEqual([supplement.visualOnly,supplement.workdayReplayed,supplement.saveInvoked,supplement.tradeInvoked,supplement.visualReportSha256],[true,false,false,false,proof.visualReportSha256]);
  const rows=originalModuleStaticPlacements(source,entry.sourceVersion).map(r=>({...r,at:r.at.map((n,i)=>n+scope.origin[i])})),views=[];for(const [i,c]of visual.visualUnion.captured.entries()){assert.equal(c.imageSha256,proof.visualImages[i]);const png=await open(c.imageSha256);assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');views.push({...c,review:{accepted:true}});}
  assert.equal(views.length,proof.visualImages.length);assert(qualifyVisualViews(rows,views,{coverageMode:'complete-union'}).ok);
  const direct=JSON.parse(await open(proof.directVisualReviewSha256)),images=[...proof.visualImages,...['front.png','worker.png','cold-worker.png','quote.png','trade.png','settings-save.png'].map(name=>proof.files[name])];assert.deepEqual([direct.canonicalId,direct.sourceVersion,direct.site,direct.accepted,direct.historicalBaseManifestSha256,direct.historicalStockVerifierResultSha256,direct.archivedReportSha256,direct.images],[entry.canonicalId,entry.sourceVersion,scope.site,true,proof.historicalBaseManifestSha256,proof.historicalStockVerifierResultSha256,proof.files['report.json'],images],'Historical partner requires exact independent visual/stock owner review');
 }
 return [...pins];
}
