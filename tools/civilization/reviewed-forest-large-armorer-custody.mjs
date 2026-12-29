import assert from 'node:assert/strict';import{createHash}from'node:crypto';import{gunzipSync}from'node:zlib';import{checkColdCustody}from'../../tests/forest-armorer-713-stock/helpers/civ-prestige-cold-custody.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex'),eq=assert.deepEqual,id='r3:armorer:enchanted-forest:large:5',version='4cfe81b4b32874fd41f97691f673c2551609c7ea38d4cb2e559f91b1ff428e0e',head='b7720249f66f56f163fd1bc4ff05ab92923d2c24';
const exactSites=Object.freeze([
  {
    "site": "civ:surface-v1:1417612859:-26:15",
    "report": "7988272c0e8c7c64b15bcc4c3c958a8348e0747105e01559329faf60fb6b88fb",
    "visual": "605931d9a38f720316803af3f40d6124058726b4c1bd695a4cfc43f7d4a4939f",
    "direct": "9f6e771f0044240c766ad9a0743bd8bc280cf020a0cd70b2117bde7e44e9418b",
    "go": "825a8878bacab7e0c05745f944f2c544cd74efe6bd2cd1a773f2a729413d5b14",
    "independent": "a73f0819443fa77b612c7cf8232cec736c86b7bb0c0be8ffb10eab5130d7d6ac"
  },
  {
    "site": "civ:surface-v1:180:7:24",
    "report": "badadf43109b6ef4301f1ca6e464e4d41dd22f60a5c2800d6e6f2ffbeb1f37d1",
    "visual": "77582146f6dd89ca79fc6776d63b111936f4f27ee1c0351a345ff4fb375cde37",
    "direct": "78cd3be88a01e70df5a2b092a479d89375ac4c4fb37a8ac68ca2dd0bf5c568bf",
    "go": "0873a3c53bc4c7178721e0d08d4beb41eb0a1f69644d4f95598fc8d1feb846a6",
    "independent": "10a1dbb0e937c6bdacc195f6aac5366562c4bef435690225483f2895cc53331d"
  }
]); // populated only from both closed signed actuals
const historical=['6eb44c97c789c9be281ade2780024ca5881b1ae1ce551aab9908a1afc6db09b5','f5b22e9172aa221a89fa17f332965357d0a04ed78f0ee61ee076aa343ab2f841','86025257f7e78c8ce617bcbb69a4cb9ffd710cddb0b8da8c69c233120311f871','c75db8e99a0b586d01f442be38b7d485050651f962e9a302776b5ecd806002c2','99dabd4c6531547c7b1c7a036fe9c0812c87cfc5789186083e7b402cd60ff103','4f6d6a15fcc62bd72913c281012a219d5055218fc41a587e18a9a257e5c2f30e','bb58896f21a2da82ee8a237d6836ca390ba81a7cbe4474d4bba054996c31f157'];
export async function verifyForestLargeArmorerCustody({entry,sites,proofs,readArtifact}){
 eq([entry.canonicalId,entry.sourceVersion],[id,version]);assert(exactSites.length===2&&sites.length===2&&new Set(sites.map(s=>s.scope.seed)).size===2);const pins=new Set(),read=async p=>{assert.match(p,/^[a-f0-9]{64}$/);const b=Buffer.from(await readArtifact(p));eq(sha(b),p);pins.add(p);return b},j=async p=>JSON.parse(await read(p));const histories=[];
 for(const x of exactSites){const p=proofs.find(p=>p.site===x.site),site=sites.find(s=>s.scope.site===x.site);assert(p&&site);const f=p.files,c=p.rootCustody;assert(c);eq([f.report,f.visual,f.directReview,c.rootGo,c.independent],[x.report,x.visual,x.direct,x.go,x.independent]);const r=await j(f.report),go=await j(c.rootGo),direct=await j(f.directReview),independent=await j(c.independent),manifest=await j(f.manifest);eq([r.scope.site,r.plot.origin,r.head,r.queueRevision,r.authorizationSha256],[x.site,site.scope.origin,head,1491,c.rootGo]);eq([go.schema,go.signer,go.decision,go.ownerVerified,go.fullExclusionVerified,go.publicationAuthorized,go.authorityHead,go.queueRevision,go.site,go.sourceVersion,go.pairSha256,go.nativeReportSha256,go.planSha256,go.manifestSha256,go.runnerSha256],['mythwrought.armorer-segment-go.v1','Root','GO',true,true,false,head,1491,x.site,version,f.pair,f.native,f.plan,f.manifest,r.runnerSha256]);eq([c.runner,c.rootGate,c.segmentRegistry,c.segmentVerifier,c.reservation],[r.runnerSha256,go.gateSha256,go.segmentRegistrySha256,go.segmentVerifierSha256,go.reservationSha256]);for(const p of [c.runner,c.rootGate,c.segmentRegistry,c.segmentVerifier,c.reservation])await read(p);const asset=manifest.assets['./assets/civilization/ordinary-desert-production/services/'+version+'.json.gz'];eq(sha(gunzipSync(await read(asset))),version);assert(Date.parse(go.signedUTC)<=r.custody.profileAbsentMs&&r.custody.launches[1].closedMs<=Date.parse(go.expiresUTC));eq([direct.reviewer,direct.accepted,direct.wholeShellCredit,direct.segmentComposite],['Root',true,false,true]);assert(Date.parse(direct.reviewedUTC)>=r.custody.launches[1].closedMs&&Date.parse(direct.reviewedUTC)<=Date.now());eq([independent.closed,independent.site.scope,independent.proof.files,independent.proof.atomic,independent.proof.segmentOccupancy,independent.goPin],[true,site.scope,f,p.atomic,p.segmentOccupancy,c.rootGo]);assert(independent.stock.verifiedFunctional);const audit=await j(f.coldAudit);checkColdCustody(r.custody,audit);for(const l of r.custody.launches)for(const s of l.sessions)eq((await read(s.sha256)).length,s.bytes);const h=r.custody.launches[1].historySha256;eq(h,independent.coldHistory);await read(h);histories.push(h);eq(c.historyRefusals,historical);
 }
 assert(new Set(histories).size===2);for(const p of historical.slice(0,4)){const refusal=await j(p);assert(refusal.results.every(r=>r.state==='terrain-refusal'));assert(!refusal.productionQualified);}const old=await j(historical[4]);assert(old.ready===false&&!old.installed&&!old.verified&&old.reason==='no-complementary-grounded-whole-shell'&&old.plot.sourceVersion===version&&old.owners.length===28);for(const p of historical.slice(5))await read(p);
 return [...pins];
}
