import {watchtower165Profile as fitted165} from './watchtower165-bearing-pins.mjs';
import {watchtower418Profile as fitted418} from './watchtower418-bearing-pins.mjs';
// Hunter approved these exact 15 original watchtower regional finishes on 2026-12-25.
// Source pins and role-specific counts constrain the receiving overlay; no generic or user edits.
const approved=new Map([
  [
    "r3:watchtower:desert:large:2",
    {
      "sourceVersion": "d18a926a85bb496fcfe568f9ca408632e9ce78cd2a9064354d0da35580d0b2b4",
      "counts": {
        "wall:pack5:080": 2594,
        "regional-inset:pack5:080": 3
      }
    }
  ],
  [
    "r3:watchtower:desert:medium:2",
    {
      "sourceVersion": "af17c071e9921bd61af57d94dd2a76ce0080969eb364c040e6488a4a1ee7b71c",
      "counts": {
        "wall:pack5:080": 1567,
        "regional-inset:pack5:080": 3
      }
    }
  ],
  [
    "r3:watchtower:desert:small:2",
    {
      "sourceVersion": "1867f4ddc93c72539cad3dee3778827e8ea0cf0a0ad2a9349dd8b71da28fed62",
      "counts": {
        "wall:pack5:080": 850,
        "regional-inset:pack5:080": 3
      }
    }
  ],
  [
    "r3:watchtower:enchanted-forest:large:2",
    {
      "sourceVersion": "423d133f8764a4ccd062c646b8cb4658b2c2b407415592b8f25a9f12909f9d37",
      "counts": {
        "regional-inset:pack5:079": 3
      }
    }
  ],
  [
    "r3:watchtower:enchanted-forest:medium:2",
    {
      "sourceVersion": "fd581f1a081c91600b38f9eaa652c8fbcd2d471dfdc81cbd1db01d34a0b01542",
      "counts": {
        "regional-inset:pack5:079": 3
      }
    }
  ],
  [
    "r3:watchtower:enchanted-forest:small:2",
    {
      "sourceVersion": "d6f014912ecac8cb8d050fb6fac82edd88d5aefbb54ff9f396c4e9813a1c2d6d",
      "counts": {
        "regional-inset:pack5:079": 3
      }
    }
  ],
  [
    "r3:watchtower:mountain:large:2",
    {
      "sourceVersion": "9d972fdd37b130ef4825c02e2cdc54a6e8a5fc3adae4eaa46d6506184d9dd312",
      "counts": {
        "regional-inset:pack5:080": 3
      }
    }
  ],
  [
    "r3:watchtower:mountain:medium:2",
    {
      "sourceVersion": "df3592fe977143612ac64c14e53c42b8da78ab6ec519c7a0e4f124224a7e6bae",
      "counts": {
        "regional-inset:pack5:080": 3
      }
    }
  ],
  [
    "r3:watchtower:mountain:small:2",
    {
      "sourceVersion": "e02126038e438a289ca0946f35d23e10879ca73cccc98c383787e95d5e65c5a1",
      "counts": {
        "regional-inset:pack5:080": 3
      }
    }
  ],
  [
    "r3:watchtower:snow:large:2",
    {
      "sourceVersion": "4cbe55a481e480009f4dc2ed16a4980b249b1f169e1539d886b1a1f7701218e3",
      "counts": {
        "floor:pack5:081": 2003,
        "roof:pack5:081": 1064,
        "regional-inset:pack5:081": 3
      }
    }
  ],
  [
    "r3:watchtower:snow:medium:2",
    {
      "sourceVersion": "347124cf63a3fafcdbc884b8a8225708ddcf0f7f070c4ee3ce5683fb858df5b9",
      "counts": {
        "floor:pack5:081": 1237,
        "roof:pack5:081": 643,
        "regional-inset:pack5:081": 3
      }
    }
  ],
  [
    "r3:watchtower:snow:small:2",
    {
      "sourceVersion": "ac42186fb42798999500f02de09dc04f570316abdbdd8161a4a37c56f55beffa",
      "counts": {
        "floor:pack5:081": 606,
        "roof:pack5:081": 338,
        "regional-inset:pack5:081": 3
      }
    }
  ],
  [
    "r3:watchtower:temperate:large:2",
    {
      "sourceVersion": "0ebeecd256f30e2bd8a0cbf1dc330d5fcde50be2972a163d22b375485008cf0f",
      "counts": {
        "regional-inset:pack5:079": 3
      }
    }
  ],
  [
    "r3:watchtower:temperate:medium:2",
    {
      "sourceVersion": "d22b16e0e97aacb238603ac78c67e963f35a8cfc37fe96471252b502cc9f284a",
      "counts": {
        "regional-inset:pack5:079": 3
      }
    }
  ],
  [
    "r3:watchtower:temperate:small:2",
    {
      "sourceVersion": "8532e25c3bddfde459f6daf934a8ffc4f96c54c6eb925f6bcc188292ef365786",
      "counts": {
        "regional-inset:pack5:079": 3
      }
    }
  ]
]);
export const reviewedVariant2WatchtowerSources=Object.freeze([...approved].map(([canonicalId,r])=>({canonicalId,...r})));
export function reviewedVariant2WatchtowerSurfaceBindings(blueprint,sourceVersion){
 const source=approved.get(blueprint?.id);const successor=[fitted418,fitted165].some(p=>blueprint?.id===p.canonicalId&&sourceVersion===p.sourceVersion&&JSON.stringify(blueprint.localBearings)===JSON.stringify(p.profile));if(!source||(!successor&&source.sourceVersion!==sourceVersion)||blueprint.type!=='watchtower')return null;
 const counts={},bindings=new Map();for(const m of blueprint.modules)for(const row of m.cells??[]){const[x,y,z,asset,authored,...extra]=row;if(!String(asset).startsWith('pack5:'))continue;const k=m.role+':'+asset,key=[x,y,z].join();if(authored!==undefined||extra.length||bindings.has(key)||!Object.hasOwn(source.counts,k))throw Error('Unreviewed original lookout surface row');counts[k]=(counts[k]||0)+1;
 if(asset==='pack5:080')bindings.set(key,{asset,orientation:'north',variant:'hearth-running-bond',role:m.role});
 else if(asset==='pack5:079')bindings.set(key,{asset,orientation:'east',variant:'chalk-lime-oak-backed',role:m.role});
 else if(asset==='pack5:081'&&m.role==='floor')bindings.set(key,{asset,orientation:'north',variant:'moonwoven-glaze-sandstone-backed',role:m.role});
 else if(asset==='pack5:081'&&['roof','regional-inset'].includes(m.role))bindings.set(key,{asset,orientation:'north',variant:'moonwoven-glaze-sandstone-backed',role:m.role});
 else throw Error('Unsupported approved lookout surface row');}
 if(Object.keys(counts).length!==Object.keys(source.counts).length||Object.entries(source.counts).some(([k,count])=>counts[k]!==count))throw Error('Approved original lookout surface counts changed');return bindings;
}
