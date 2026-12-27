// Developer-only. Indices refer to the static cells after authored doors are resolved.
// Neither a raw blueprint tag nor a hash from the visual file supplies an assignment.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {buildHearthsDoorSuccessor} from '../../assets/civilization/seed42/catalog-runtime.mjs';
import {buildReviewedHearthOverlay,inventoryWorktableOverrides} from '../../src/civilization/reviewed-hearth-overlay.mjs';
import {housePositions,resolveHearthCell} from '../../src/civilization/hearth-materializer.mjs';
import {resolvePack2BuilderAsset} from '../../src/builder-assets/pack2.mjs';
import {inspectPack5SourceAdmissibility} from './prestige-pack5-source-precheck.mjs';
import {nativeHearthOverlay} from './native-hearth-overlay.mjs';
import {validInnSconceReceiving} from './original-service-workday.mjs';

const hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');

// Caller authenticates the frozen Builder and its exact blueprint before this step.
export function deriveHearthVariants(blueprint,sourceVersion,auditM1PhysicalSources,pairedDoors,expectedPayloadSha256=sourceVersion){
  const canonicalId=blueprint.id;
  assert.equal(hash(blueprint),expectedPayloadSha256,'Different original payload');
  const {overlay,overrides}=nativeHearthOverlay(blueprint,{buildHearthsDoorSuccessor,auditM1PhysicalSources,pairedDoors});
  const review=pairedDoors?{doorOverlays:{[canonicalId]:pairedDoors}}:{};
  const base=buildReviewedHearthOverlay(blueprint,sourceVersion,review,buildHearthsDoorSuccessor);
  const tables=inventoryWorktableOverrides(blueprint,sourceVersion);
  if(tables.length)assert.deepEqual(overrides,tables,'Inventory worktable receipt differs');
  const seen=new Set();
  for(const [index,patch] of overrides){
    const cell=base.staticPlacements[index];
    if(tables.length){
      assert.equal(resolveHearthCell(cell).numericId,172);
      continue;
    }
    if(blueprint.category==='inn'&&blueprint.placements[index]?.asset==='pack4:064'){
      assert(Number.isSafeInteger(index)&&!seen.has(index)&&validInnSconceReceiving(blueprint,index,patch,patch),'Unverified inn wall mount');
      seen.add(index);continue;
    }
    assert(Number.isSafeInteger(index)&&!seen.has(index)&&cell?.asset.startsWith('pack5:')&&
      cell.variant===undefined,'Expected an unassigned Pack 5 successor cell');
    assert.deepEqual(Object.keys(patch),['variant'],'Only variant assignments are supported');
    assert.equal(typeof patch.variant,'string');
    seen.add(index);
  }
  const binding={sourceVersion,overrides};
  const mounted=buildReviewedHearthOverlay(blueprint,sourceVersion,
    {...review,fixtureOverlays:{[canonicalId]:binding}},buildHearthsDoorSuccessor);
  const overlaySha256=hash(overlay);
  const pack5=inspectPack5SourceAdmissibility({canonicalId,sourceVersion,expectedPayloadSha256,blueprint,mountedOverlay:mounted,
    expectedOverlaySha256:overlaySha256});
  assert.equal(pack5.state,'verified','Unverified or unresolved successor overlay');
  return {binding,mounted,overlaySha256,pack5};
}

// Check actual restored sidecars, including explicitly authored variants and both door panels.
export function checkHearthVariantOwners(mounted,plot,pack5,pack2){
  const {at}=housePositions(mounted,plot);
  const anchors=rows=>new Map(rows.map(row=>[row.slice(0,3).join(','),row]));
  const actual=anchors(pack5.entries);
  assert.equal(actual.size,pack5.entries.length,'Duplicate restored Pack 5 anchor');
  for(const cell of mounted.staticPlacements){
    if(!cell.asset.startsWith('pack5:'))continue;
    const pos=at(cell.at),key=pos.join(','),shape=resolveHearthCell(cell);
    assert.deepEqual(actual.get(key),[...pos,cell.asset,(shape.orientation+plot.turns)%4,shape.variant],
      'Different mounted Pack 5 fixture at '+key);
    actual.delete(key);
  }
  assert.equal(actual.size,0,'Unexpected Pack 5 fixture');
  const panels=anchors(pack2.cells);
  assert.equal(panels.size,pack2.cells.length,'Duplicate Pack 2 cell');
  for(const door of mounted.doors){
    const {blockId,state}=resolvePack2BuilderAsset(door.asset,(door.yaw+plot.turns)%4,{open:true,...(door.variant!==undefined&&{variant:door.variant})});
    assert.equal(door.cells.length,2);
    for(const point of door.cells){
      const pos=at(point);
      assert.deepEqual(panels.get(pos.join(',')),[...pos,blockId,state],'Different mounted door panel');
    }
  }
}
