import{verifySnowAcademyOverlayA,verifySnowAcademyOverlayB}from'./reviewed-snow-academy-overlay.mjs';import assert from'node:assert/strict';import{createHash}from'node:crypto';import{verifySnowAcademyActual,snowAcademy}from'./reviewed-snow-academy-actual.mjs';import{openVillagePlacementStage}from'../../src/civilization/placement-stage.mjs';import{requireReviewedPassiveSource}from'./reviewed-passive-institution-policy.mjs';
const eq=assert.deepStrictEqual,sha=b=>createHash('sha256').update(b).digest('hex'),hash=x=>sha(JSON.stringify(x)),exact=Object.freeze([
  {
    "label": "A",
    "report": "c4cb48d286dfaf0d1e92988848959c46d1ba35f36b01e2a2347034a98d5b5227",
    "pair": "0a223f4ee66bb3b72acf3dbd4f946c73c644b152cbbebd892a06d42853690e32",
    "direct": "0bd6f3f75677a5814a663c6bcd28878ae80b8bbc5d64d274a1f8f2b1816ab7f4",
    "independent": "1437e72f0091529d82fca5f56e22f6580b9a95da3dde1697d6bce47aedfec33c",
    "runner": "44ce73be735c32a70a89637ef76f55c1c04ccbaa98ade1f2c3c928f84de71b79",
    "healthFile": "3f7f6dec129ca18ee68d44cb8e704a72e28b45dcbbec616e6e0f10cd2c39b100",
    "supplement": {
      "independent": "d448fdc9038cbd206a29b5d8f55752a4e3289a80e5d4b1505a5f5db2d42f43e1",
      "files": {
        "report.json": "0dfa305a9003ee2a86e559cb568b8e4f0945dd509327e23d6ef7d62f5bba5e6e",
        "signed-GO.json": "25eeb2e659426c671aa0333c949f29cbfa2023de92d46a782f77205b2ded02a8",
        "private-manifest.json": "b7a02309510526d8200e6a1d291d21ab7379d7f1623775096b20df1a21bd4432",
        "original-report.json": "c4cb48d286dfaf0d1e92988848959c46d1ba35f36b01e2a2347034a98d5b5227",
        "original-cold-audit.json": "d204c2f74d0f342867e954f3828e936fcf21a58214a4d265c26393aa4f372e22",
        "original-optical-refusal.json": "d235fc109030d6ee39a9abfd48d30d415a2856800041abef40eb0fff886818fd",
        "original-install-refusal.json": "fa0fb07739239b42a2f77de04401730f9117f683a06644b451c5c9ada8580308",
        "original-v2-install-refusal.json": "97856625c10b92a21c8d48c4826e2bc765489c9435241aa8201aea287e03a094",
        "original-v2-cache-refusal.json": "72bd442f862071d4bbd788c3078c9ee109a8531c665a89db5885b99873f7ecd8",
        "cache-before-control.json": "5dea8b3ca2713ef55b2e12c95ebf468175a04f4e622ffa68ae10814a5a136bc6",
        "warm-interior-witness.json": "5823e3ba047652384b57ea2f6be561e3b19e87df62fb0f5bd1b041503fa53772",
        "warm-hall-witness.json": "254d29b2f483bec5becc69a2ee9db1daa6fd866807a837a50c860f6ea33c4f3c",
        "warm-exterior-witness.json": "349bf7675e07de3c65e8c01b1b2de4a6fb521681d39664bf4188011b24f11fc7",
        "cold-hall-witness.json": "c7e3c3c731edc72d01bbb8a4402df5d7ce8dbbb26d7895a08f47e03748f5c87c"
      },
      "runner": "1bcc9448a5c8acaaae78f860582e21cad4608509f1e7e01c2e9a9d66cda370f5",
      "candidate": "c1cbb788bd2a9706d539f421060728d6da4e82d2318b973d902ce3aa505b4a6f"
    }
  },
  {
    "label": "B",
    "report": "b8a5bb741d79c26158c1bab92b7246d837be36ea71c1e17b98a6c1b4360f77cd",
    "pair": "f613e4dd64cf53a9d25451f14916e9bac6863b14139bc0ff6b7b130f144e4db2",
    "direct": "1ea0835bd0488771bf1e6b2bef8d6c7c9ea8c42c93b9ff2b77dc9a41ef315dfb",
    "independent": "0aacdb36e9e73b5de534ef363dec87a55e864eb1f1ea024fd9b894858da3aeb8",
    "runner": "e48042d408c18e78cd8c76abb89b5cba24ed916ea9a88fdb225797d4e18834f7",
    "healthFile": "3f7f6dec129ca18ee68d44cb8e704a72e28b45dcbbec616e6e0f10cd2c39b100",
    "supplement": null,
    "budgetHelper": "2276a049ec1e37d2c6b9c1ea02c3869340a344fb886b5787b66635751bf71573",
    "priorRefusal": "0f84e195b16c8c3d463fe4c3846ab3d8ae6e59e5a5111f372660a0fdf05d3aad"
  }
]),basisPin="597ff67865dcf11cc73c5ea77ceccddc679dc5093d7d4191855f6eb9171a3224";
export async function verifyReviewedSnowAcademyFresh({entry,prefab,sites,readArtifact}){
 eq([entry.canonicalId,entry.sourceVersion,entry.role,entry.classes,entry.turns],[snowAcademy.id,snowAcademy.version,'passive-public-access',['village'],0]);eq(hash(entry.placement),snowAcademy.contract);eq(sites.length,2);eq(exact.length,2);const pins=new Set(),raw=async p=>{assert.match(p,/^[a-f0-9]{64}$/);const b=Buffer.from(await readArtifact(p));eq(sha(b),p);pins.add(p);return b},j=async p=>JSON.parse(await raw(p));assert(Object.values(prefab.evidence).every(x=>x.artifactSha256===basisPin));const basis=await j(basisPin);eq(basis.subject,prefab.subject);eq(basis.sites,exact);const owner=await j(basis.ownerSummary),receipt=await j(basis.receipt);eq(owner.receipt,basis.receipt);eq([receipt.head,receipt.revision,receipt.officialCount,receipt.queueSha256,receipt.claimsSha256,receipt.ownersSha256],['8c6867120fbaa73580de80587a23e57f2604611c',1502,718,'f265974c90eea59f2089b3c5c65ee7bd8c7cd6af109d960d9cabd5875273da3b','ed7b0a84745395d3a507b12d37977ae895a66a7b415b98534f81841c14138cd2','1c8a88c623a50b178181420037ad1aaad935896b72288e74768eb7623d8fa04b']);eq(owner.sites.length,2);eq(new Set(sites.map(x=>x.scope.seed)).size,2);eq(new Set(sites.map(x=>x.scope.site)).size,2);const verified=[];
 for(const [i,x]of exact.entries()){const s=sites[i],ind=await j(x.independent),direct=await j(x.direct);eq([ind.verified,ind.actualProfileReadback,ind.leg,ind.report,ind.site],[true,true,x.label,x.report,s.scope.site]);eq([direct.reviewer,direct.accepted,direct.site],['Root',true,s.scope.site]);assert(direct.images.every(z=>z.accepted===true));if(x.label==='A'){eq([direct.independent,direct.roleReport,direct.supplementReport],[x.supplement.independent,x.report,x.supplement.files['report.json']]);}else{eq([direct.independent,direct.report],[x.independent,x.report]);eq(direct.images.map(({accepted,...z})=>z),ind.images);}for(const z of direct.images)await raw(z.sha256);const doc=async k=>j(ind.files[k].sha256),f=Object.fromEntries(Object.entries(ind.files).map(([k,v])=>[k,v.sha256])),source=await doc('source'),contract=await doc('contract'),report=await doc('report'),native=await doc('native'),pair=await doc('pair'),manifest=await doc('manifest'),circuit=await doc('circuit'),walk=await doc('walk'),camera=await doc('camera'),seats=await doc('seats'),rootBinding=await doc('rootBinding'),coldAudit=await doc('coldAudit'),refusal=await doc('priorRefusal');
 assert(!refusal.verified&&refusal.error&&!refusal.settingsSave);eq(f.source,snowAcademy.version);eq(contract,entry.placement);requireReviewedPassiveSource(source,f.source);eq([x.report,x.pair],[f.report,f.pair]);eq(Date.parse(direct.reviewedUTC)>=report.browserCustody.launches[1].closedMs,true);
 const result=verifySnowAcademyActual({source,contract,report,native,pair,manifest,circuit,walk,camera,seats,rootBinding,coldAudit,pins:f,direct:x.label==='A'?null:direct});if(x.label==='A'){const b=x.supplement,si=await j(b.independent),data=async n=>j(b.files[n]);for(const p of Object.values(b.files))await raw(p);const a=await data('report.json'),go=await data('signed-GO.json'),candidate=await j(b.candidate);eq([a.priorReport,a.runner,a.goPin,a.manifest],[x.report,b.runner,b.files['signed-GO.json'],b.files['private-manifest.json']]);eq([a.originalOpticalRefusal,a.priorInstallRefusal,a.priorV2InstallRefusal,a.priorV2CacheRefusal],[b.files['original-optical-refusal.json'],b.files['original-install-refusal.json'],b.files['original-v2-install-refusal.json'],b.files['original-v2-cache-refusal.json']]);eq([b.files['original-report.json'],b.files['original-cold-audit.json']],[f.report,f.coldAudit]);eq([go.signer,go.decision,go.authority,go.publicationAuthorized],['Root','GO',false,false]);eq([candidate.manifest,candidate.version,candidate.officialCount,candidate.privatePendingCount],[a.manifest,snowAcademy.version,718,719]);assert(!candidate.authority&&!candidate.installed);const witnesses=await Promise.all(['warm-interior','warm-hall','warm-exterior','cold-hall'].map(n=>data(n+'-witness.json')));for(const[i,w]of witnesses.entries())eq(a.views[i].proofPin,b.files[w.name.replace('.png','-witness.json')]);eq(si.originalRoleReport,x.report);eq(si.supplementReport,b.files['report.json']);verifySnowAcademyOverlayA(source,report,a,si,direct,witnesses,await data('original-optical-refusal.json'),await data('private-manifest.json'));await raw(b.runner);}else{verifySnowAcademyOverlayB(source,report);await raw(x.budgetHelper);const refused=await j(x.priorRefusal);assert(!refused.verified&&refused.error&&!refused.settingsSave);}eq(result.owners,ind.owners);eq(result.cells,ind.cells);eq(result.routeStops,229);eq(result.sixRooms,true);eq(result.images,ind.images);const scope=result.scope,plot=result.plot,P=openVillagePlacementStage(pair.placement,scope).stage;eq(s.scope,{...scope,classification:'village',biome:'snow',turns:0,origin:plot.origin,placementAuthority:'ordinary',servicePath:'ordinary',placementSha256:sha(pair.placement),pavingSha256:sha(pair.paving),runtimeDependenciesSha256:f.manifest,baselineSha256:hash(P.before)});
 eq([s.evidence.bearing.artifactSha256,s.evidence.road.artifactSha256,s.evidence.gameplay.artifactSha256,s.evidence.settingsSave.artifactSha256,s.evidence.offlineRecovery.artifactSha256],[f.pair,f.pair,f.report,f.report,f.report]);
 const o=owner.sites[i];eq([o.site,o.pair,o.geometry,o.foreign],[scope.site,f.pair,rootBinding.fullGeometry,0]);assert(o.coverageComplete&&o.exactSelfExcluded);eq(rootBinding.authorityFiles.map(v=>v[1]),[receipt.queueSha256,receipt.poolSha256,receipt.claimsSha256,receipt.ownersSha256]);
 for(const v of Object.values(ind.files))await raw(v.sha256);await raw(x.runner);await raw(x.healthFile);eq(x.runner,report.runnerSha256);eq(x.healthFile,rootBinding.healthPin);verified.push(result);
 }
 eq(verified[0].cells,verified[1].cells);for(const o of [prefab,...sites])for(const v of Object.values(o.evidence))assert(pins.has(v.artifactSha256));return [...pins];
}

