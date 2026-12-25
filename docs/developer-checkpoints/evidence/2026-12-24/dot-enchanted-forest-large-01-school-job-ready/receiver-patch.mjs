import fs from 'node:fs';import assert from 'node:assert/strict';
const file='src/civilization/ordinary-registered-school.mjs',p=JSON.parse(fs.readFileSync('ForestLargeSchool01-pending-map-rows.json','utf8'));
const id='r4:schoolhouse:enchanted-forest:large:01';assert(p.version[0]===id&&p.authored[0]===id&&p.native[0]===id);
let s=fs.readFileSync(file,'utf8');assert(!s.includes(id));
p.authored[1].settlement='town';
for(const [n,v] of [['versions',p.version],['authored',p.authored],['nativeContracts',p.native]]){const a='const '+n+' = new Map([';assert(s.includes(a));s=s.replace(a,a+'\n  '+JSON.stringify(v)+',');}
for(const [a,b] of [["settlement:'village', placementContractSha256","settlement:authored.get(plot.canonicalId).settlement??'village', placementContractSha256"],["settlementClassForSite(scope.site)!=='village' ||","!['village','town'].includes(settlementClassForSite(scope.site)) ||"],["displayName:'Village Teacher'","displayName:source.settlement==='town'?'Town Teacher':'Village Teacher'"],["(source.biome==='desert'?'Desert Village School':'Village School')","(source.settlement==='town'?'Town School':source.biome==='desert'?'Desert Village School':'Village School')"]]){assert(s.includes(a),a);s=s.replace(a,b);}
fs.writeFileSync(file,s);
const writer='tools/civilization/pending-prestige-source.mjs';let w=fs.readFileSync(writer,'utf8');assert(w.includes("'two-installed-village-teacher-jobs'"));w=w.replace("'two-installed-village-teacher-jobs'","'two-installed-'+registeredSchool.settlement+'-teacher-jobs'");fs.writeFileSync(writer,w);
