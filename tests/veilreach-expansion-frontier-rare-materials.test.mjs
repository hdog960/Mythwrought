import assert from 'node:assert/strict';
import test from 'node:test';
import {BLOCK} from '../src/voxel.mjs';
import {SKY_DAY_MS} from '../src/world-clock.mjs';
import {archipelagoLayouts,openFrontierArchipelago} from '../src/veilreach-expansion/frontier-archipelago.mjs';
import {archipelagoStructures,mountArchipelagoStructure} from '../src/veilreach-expansion/frontier-archipelago-structures.mjs';
import {frontierWildlife} from '../src/veilreach-expansion/frontier-wildlife.mjs';
import {archipelagoEcosystemFor} from '../src/veilreach-expansion/frontier-ecosystems.mjs';
import {ancientFrontierMaterials,aerialFrontierMaterials,archipelagoOrganicMaterials,
  observeAncientFrontierMaterial,observeArchipelagoOrganic,observeAerialFrontierMaterial,sampleAerialFrontierMaterial
} from '../src/veilreach-expansion/frontier-rare-materials.mjs';

const terrain={get:(_x,y)=>y<8?BLOCK.STONE:BLOCK.AIR,getPack2State:()=>null};
const prior={profile:{seed:27206},get:()=>BLOCK.AIR,sectionMask:()=>0};
const openLayout=id=>openFrontierArchipelago(prior,terrain,id,()=>true);

test('eight ancient materials have original supported structure hosts and authentic action observations',()=>{
  assert.equal(ancientFrontierMaterials.length,8);
  for(const material of ancientFrontierMaterials){
    const {layout}=archipelagoStructures.find(row=>row.id===material.structure);
    const source=mountArchipelagoStructure(openLayout(layout),material.structure);
    const [x,y,z]=source.structure.signature;
    const attempt={source,world:source,eye:[x+.5,y+2,z+.5],direction:[0,-1,0],
      tool:material.tool,mode:'survival',isResident:()=>true,verifyAction:()=>true};
    assert.deepEqual(observeAncientFrontierMaterial(attempt),{id:material.id,cell:[x,y,z]});
    assert.equal(observeAncientFrontierMaterial({...attempt,mode:'creative'}),null);
    assert.equal(observeAncientFrontierMaterial({...attempt,verifyAction:()=>false}),null);
    const edited={...source,edits:new Map([[[x,y,z].join(','),source.get(x,y,z)]])};
    assert.equal(observeAncientFrontierMaterial({...attempt,world:edited}),null);
  }
});

test('eight atmospheric resources are collectible at native surfaces only during the owner clock window',()=>{
  assert.equal(aerialFrontierMaterials.length,8);
  const found=new Set();
  for(const {id} of archipelagoLayouts){
    if(found.size===8)break;
    const source=openLayout(id);
    for(const island of source.archipelago.islands){
      let material=aerialFrontierMaterials.find(row=>row.reliefs.includes(island.relief));
      if(!material||found.has(material.id))continue;
      const phaseMs=(material.hours[0]+.1)*SKY_DAY_MS/24;
      search: for(let x=island.x-island.radius;x<=island.x+island.radius;x++)
        for(let z=island.z-island.radiusZ;z<=island.z+island.radiusZ;z++){
          let y=island.floor+34;
          while(y>island.floor&&source.get(x,y,z)===BLOCK.AIR)y--;
          const cell=[x,y+1,z];
          if(sampleAerialFrontierMaterial(source,cell,phaseMs)!==material)continue;
          const attempt={source,world:source,cell,clock:{phaseMs},mode:'survival',tool:material.tool,
            isResident:()=>true,verifyClock:()=>true,verifyAction:()=>true};
          assert.deepEqual(observeAerialFrontierMaterial(attempt),{id:material.id,cell});
          assert.equal(observeAerialFrontierMaterial({...attempt,verifyClock:()=>false}),null);
          assert.equal(observeAerialFrontierMaterial({...attempt,clock:{phaseMs:material.hours[1]*SKY_DAY_MS/24}}),null);
          found.add(material.id);
          break search;
        }
    }
  }
  assert.equal(found.size,8,[...found].join(', '));
});

test('the eight organic candidates bind real species and owner-issued material witnesses',()=>{
  assert.equal(frontierWildlife.length+archipelagoOrganicMaterials.length,8);
  for(const material of archipelagoOrganicMaterials){
    const layout=archipelagoLayouts.find(row=>row.nodes.some(site=>archipelagoEcosystemFor(site)?.id===material.ecosystem));
    const source=openLayout(layout.id);
    const receipt={mode:'survival',species:material.species,profile:source.profile,kind:material.yieldKind};
    const attempt={source,receipt,verifyYield:event=>event===receipt};
    assert.equal(observeArchipelagoOrganic(attempt)?.id,material.id);
    assert.equal(observeArchipelagoOrganic({...attempt,verifyYield:()=>false}),null);
    assert.equal(observeArchipelagoOrganic({...attempt,receipt:{...receipt,mode:'creative'},verifyYield:()=>true}),null);
  }
});
