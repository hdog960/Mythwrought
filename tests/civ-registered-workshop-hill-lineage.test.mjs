import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {authorizeOrdinaryInstitutionHill, exactTownMasonHill} from '../src/civilization/ordinary-theater-hill.mjs';
import {stonemasons} from '../src/civilization/original-stonemasons.mjs';
import {materialWorkshops} from '../src/civilization/original-material-workshops.mjs';
const hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex'),sha=v=>createHash('sha256').update(v).digest('hex');
const fixtures=[
  {
    "id": "r3a:carpenter:enchanted-forest:small:1",
    "version": "37b141a32794e3e0e51195ba804f31fc94144146d350800188db92d020cfe4c5",
    "contractSha256": "8bb25d4562f393e9258e98ae429ca81536d627051671c9b299a7b96cfc6226c2",
    "sourcePath": "docs/developer-checkpoints/evidence/2026-12-29/scout-six-workshops-frostwake/306/repaired-source.json",
    "contractPath": "docs/developer-checkpoints/evidence/2026-12-29/scout-six-workshops-frostwake/306/repaired-contract.json",
    "site": {
      "classification": "village",
      "biome": "enchanted-forest"
    }
  },
  {
    "id": "r3a:carpenter:mountain:medium:1",
    "version": "02482ba53ba177397519c2de6d70e4ee3fe7cdcea3fa7b0f2c78008dcc26d675",
    "contractSha256": "df9ad4ba84096380def8f02ee78e9de973998767590a54573f8cc322e79c7db9",
    "sourcePath": "docs/developer-checkpoints/evidence/2026-12-29/scout-extra-workshops-embassies/309/repaired-source.json",
    "contractPath": "docs/developer-checkpoints/evidence/2026-12-29/scout-extra-workshops-embassies/309/repaired-contract.json",
    "site": {
      "classification": "village",
      "biome": "mountain"
    }
  },
  {
    "id": "r3a:carpenter:mountain:small:1",
    "version": "5c5d374b848849b78ff21c112bbd739ebfd949df57b93131e45d4465da9c383d",
    "contractSha256": "7a5bde4e689fbd813ae965b1329e270b4d9d168d31654c874bd5e669c60f61dd",
    "sourcePath": "docs/developer-checkpoints/evidence/2026-12-29/scout-six-workshops-frostwake/311/repaired-source.json",
    "contractPath": "docs/developer-checkpoints/evidence/2026-12-29/scout-six-workshops-frostwake/311/repaired-contract.json",
    "site": {
      "classification": "village",
      "biome": "mountain"
    }
  },
  {
    "id": "r3a:carpenter:enchanted-forest:large:1",
    "version": "d65200580a419868ef46ccf2a1a46e5ecebc1657dccfaa56912648bbf573a03c",
    "contractSha256": "2900899440d5c4a14423ab3f345a2d9ce25450d2a77aa8bd1756721a0feac00d",
    "sourcePath": "docs/developer-checkpoints/evidence/2026-12-29/scout-large-six/304/repaired-source.json",
    "contractPath": "docs/developer-checkpoints/evidence/2026-12-29/scout-large-six/304/repaired-contract.json",
    "site": {
      "classification": "town",
      "biome": "enchanted-forest"
    }
  },
  {
    "id": "r3a:carpenter:temperate:large:1",
    "version": "85d751edbc5a7060ee58b817e6634571c8557bd36a190ec25df835bf79cef39f",
    "contractSha256": "4b57885eecff5ae3e1a38add94751c6c23033645deb37ed60ba71dc6c219b125",
    "sourcePath": "docs/developer-checkpoints/evidence/2026-12-29/scout-large-six/317/repaired-source.json",
    "contractPath": "docs/developer-checkpoints/evidence/2026-12-29/scout-large-six/317/repaired-contract.json",
    "site": {
      "classification": "town",
      "biome": "temperate"
    }
  },
  {
    "id": "r3a:stonemason:desert:small:1",
    "version": "2fe3af5f4d9e7f7e73a26f2070442ef52bc2ab2da0f2a756a5baafb190dab839",
    "contractSha256": "d5d12f10614f1fd813596a4740c0ad366a6994eb9a06ab5e344cb8e6386324fa",
    "sourcePath": "docs/developer-checkpoints/evidence/2026-12-29/scout-extra-workshops-embassies/226/repaired-source.json",
    "contractPath": "docs/developer-checkpoints/evidence/2026-12-29/scout-extra-workshops-embassies/226/repaired-contract.json",
    "site": {
      "classification": "town",
      "biome": "desert"
    }
  },
  {
    "id": "r3a:stonemason:enchanted-forest:large:1",
    "version": "6926ea89a4bf005fca8c74adad583388ab6561768dcdee707ea34bd9aea5a1d4",
    "contractSha256": "dca878448a2edb1759841e4c5b53030f4e72996b9ebcc983b008e0bcfc98f370",
    "sourcePath": "docs/developer-checkpoints/evidence/2026-12-29/scout-large-six/228/repaired-source.json",
    "contractPath": "docs/developer-checkpoints/evidence/2026-12-29/scout-large-six/228/repaired-contract.json",
    "site": {
      "classification": "town",
      "biome": "enchanted-forest"
    }
  },
  {
    "id": "r3a:stonemason:enchanted-forest:medium:1",
    "version": "7fb7f1ca9597eab99ea19d89c36bbe807055271848a746fe5a288f7f55aa1e64",
    "contractSha256": "b7e072cbfccba59259d714684feb5d29c1879361fd368edcb9987f1d536b9a4b",
    "sourcePath": "docs/developer-checkpoints/evidence/2026-12-29/scout-extra-workshops-embassies/230/repaired-source.json",
    "contractPath": "docs/developer-checkpoints/evidence/2026-12-29/scout-extra-workshops-embassies/230/repaired-contract.json",
    "site": {
      "classification": "town",
      "biome": "enchanted-forest"
    }
  },
  {
    "id": "r3a:stonemason:enchanted-forest:small:1",
    "version": "c38bec585089930807626f09a953a81bd5fffe19077057af783fd4ff93e56e8e",
    "contractSha256": "597fb87a11682a399faaf885d01729344448992ad179d50bda8d2ae17acedb0d",
    "sourcePath": "docs/developer-checkpoints/evidence/2026-12-29/scout-six-workshops-frostwake/231/repaired-source.json",
    "contractPath": "docs/developer-checkpoints/evidence/2026-12-29/scout-six-workshops-frostwake/231/repaired-contract.json",
    "site": {
      "classification": "town",
      "biome": "enchanted-forest"
    }
  },
  {
    "id": "r3a:stonemason:mountain:large:1",
    "version": "c53652fb50457b89c94ed70195bb03138c1065d6947a790e9dda83265dca5382",
    "contractSha256": "3d885dfacf0cba8758fb9b68d05b598e477b250cd4185a46b922a879ea572b8b",
    "sourcePath": "docs/developer-checkpoints/evidence/2026-12-29/scout-large-six/233/repaired-source.json",
    "contractPath": "docs/developer-checkpoints/evidence/2026-12-29/scout-large-six/233/repaired-contract.json",
    "site": {
      "classification": "town",
      "biome": "mountain"
    }
  },
  {
    "id": "r3a:stonemason:mountain:medium:1",
    "version": "8370968f7cd28cf795f86e74bdec1ee09514f3d2d554dbaab85f236f0c89855d",
    "contractSha256": "5c7dad78cf9400ade0c1534b15770ce0d6cd804e570b7bcba216e5c1751b651b",
    "sourcePath": "docs/developer-checkpoints/evidence/2026-12-29/scout-extra-workshops-embassies/234/repaired-source.json",
    "contractPath": "docs/developer-checkpoints/evidence/2026-12-29/scout-extra-workshops-embassies/234/repaired-contract.json",
    "site": {
      "classification": "town",
      "biome": "mountain"
    }
  },
  {
    "id": "r3a:stonemason:mountain:small:1",
    "version": "82c94e8920d79b3bc24f50179aa61350314539186454fb0f3849428a8b3d0679",
    "contractSha256": "ecb8b96018a19917014aa88b0b52325037d921e93c3b43358d08d535bccb04d0",
    "sourcePath": "docs/developer-checkpoints/evidence/2026-12-29/scout-six-workshops-frostwake/236/repaired-source.json",
    "contractPath": "docs/developer-checkpoints/evidence/2026-12-29/scout-six-workshops-frostwake/236/repaired-contract.json",
    "site": {
      "classification": "town",
      "biome": "mountain"
    }
  },
  {
    "id": "r3a:stonemason:snow:large:1",
    "version": "be588d6e733301204942767d7b404c141309ea189dd05efe36934dba25d949c3",
    "contractSha256": "9c30ecfbe86be6277e1e570b4733ca886e86f713080ad42e3844f4ecc89f6919",
    "sourcePath": "docs/developer-checkpoints/evidence/2026-12-29/scout-large-six/237/repaired-source.json",
    "contractPath": "docs/developer-checkpoints/evidence/2026-12-29/scout-large-six/237/repaired-contract.json",
    "site": {
      "classification": "town",
      "biome": "snow"
    }
  },
  {
    "id": "r3a:stonemason:snow:medium:1",
    "version": "67044788d90875b72ab429c75123d97dd28137adf083b0c538347556a7f5bc56",
    "contractSha256": "23f76fb9930aa72625ad47d0ac84fa838a26353a170259ab74ea94b1b253385c",
    "sourcePath": "docs/developer-checkpoints/evidence/2026-12-29/scout-extra-workshops-embassies/238/repaired-source.json",
    "contractPath": "docs/developer-checkpoints/evidence/2026-12-29/scout-extra-workshops-embassies/238/repaired-contract.json",
    "site": {
      "classification": "town",
      "biome": "snow"
    }
  },
  {
    "id": "r3a:stonemason:snow:small:1",
    "version": "86cab3de4becfb1fedab41d0fcb37c8603ddfe82ad19f8df205f664135420fe6",
    "contractSha256": "395cc5f603e50b0218eebd83045071c27af2f142e7eb33d111b8fe4c697966f2",
    "sourcePath": "docs/developer-checkpoints/evidence/2026-12-29/scout-workshops-320/r3a-stonemason-snow-small-1/repaired-source.json",
    "contractPath": "docs/developer-checkpoints/evidence/2026-12-29/scout-workshops-320/r3a-stonemason-snow-small-1/repaired-contract.json",
    "site": {
      "classification": "town",
      "biome": "snow"
    }
  },
  {
    "id": "r3a:stonemason:temperate:large:1",
    "version": "5fb8aab575d50bca20f7d1ea9e1e1c5dabc3ea8b502bf605c0a3301acf39ace1",
    "contractSha256": "bf453454c6ed60f34ec3ff6cad12d76662e30cc2b0eaae2bec83a175b7d25684",
    "sourcePath": "docs/developer-checkpoints/evidence/2026-12-29/scout-large-six/241/repaired-source.json",
    "contractPath": "docs/developer-checkpoints/evidence/2026-12-29/scout-large-six/241/repaired-contract.json",
    "site": {
      "classification": "town",
      "biome": "temperate"
    }
  },
  {
    "id": "r3a:stonemason:temperate:medium:1",
    "version": "f800c04400e30dfa0dc05a8fd8a086a63d014767998d2e349e73a9f9292c28ad",
    "contractSha256": "8fa1914e33e9ab2a443377be5865eab7a63c0d41a6f6141f3b34d1eefe5540fa",
    "sourcePath": "docs/developer-checkpoints/evidence/2026-12-29/scout-extra-workshops-embassies/242/repaired-source.json",
    "contractPath": "docs/developer-checkpoints/evidence/2026-12-29/scout-extra-workshops-embassies/242/repaired-contract.json",
    "site": {
      "classification": "town",
      "biome": "temperate"
    }
  },
  {
    "id": "r3a:stonemason:temperate:small:1",
    "version": "343dca485c8474f251668ca7fdf676f8522c7538f0472073fb5807483ea29598",
    "contractSha256": "76d8747535a133d1373c9e8d3832d2b9ba2ff929bf125c594973aa1de1e09a86",
    "sourcePath": "docs/developer-checkpoints/evidence/2026-12-29/scout-six-workshops-frostwake/244/repaired-source.json",
    "contractPath": "docs/developer-checkpoints/evidence/2026-12-29/scout-six-workshops-frostwake/244/repaired-contract.json",
    "site": {
      "classification": "town",
      "biome": "temperate"
    }
  }
];
for(const f of fixtures)test('exact repaired workshop hill authorization: '+f.id,async()=>{
 const sourceBytes=readFileSync(new URL('../'+f.sourcePath,import.meta.url)),contractBytes=readFileSync(new URL('../'+f.contractPath,import.meta.url)),source=JSON.parse(sourceBytes),contract=JSON.parse(contractBytes),row=[...stonemasons,...materialWorkshops].find(r=>r.canonicalId===f.id&&r.sourceVersion===f.version);
 assert.equal(sha(sourceBytes),f.version);assert.equal(hash(source),f.version);assert.equal(hash(contract),f.contractSha256);assert.equal(row.placementContractSha256,f.contractSha256);
 const site=f.site,auth=await authorizeOrdinaryInstitutionHill(site,source,contract);
 assert.deepEqual(auth,{source:JSON.stringify(source),contract:JSON.stringify(contract)});
 if(row.occupation==='stonemason'){const plan={canonicalId:f.id,sourceVersion:f.version,origin:[0,3,0],turns:0};assert.equal(exactTownMasonHill(site,plan),true);assert.equal(exactTownMasonHill(site,{...plan,turns:1}),false);assert.equal(exactTownMasonHill(site,{...plan,sourceVersion:'0'.repeat(64)}),false);assert.equal(exactTownMasonHill({...site,classification:'city'},plan),false);assert.equal(await authorizeOrdinaryInstitutionHill(site,source,plan),null,'a plan is not a contract permit');}
 for(const [label,s,b,c] of [['wrong class',{...site,classification:site.classification==='town'?'village':'town'},source,contract],['wrong biome',{...site,biome:'foreign'},source,contract],['wrong version',site,source,{...contract,sourceVersion:'0'.repeat(64)}],['wrong source payload',site,{...source,id:'foreign'},contract],['changed source metadata',site,{...source,probe:true},contract],['changed foundation budget',site,source,{...contract,maxFoundationCells:contract.maxFoundationCells+1}],['changed turn',site,source,{...contract,orientations:[1]}],['extra contract field',site,source,{...contract,probe:true}]])assert.equal(await authorizeOrdinaryInstitutionHill(s,b,c),null,label);
});
