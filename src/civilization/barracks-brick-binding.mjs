// Only a signed Umberbrook placement and its matching road may use the
// renderer's brick pass. The prior and repaired roofs have identical masonry.
// This reader never creates or edits a placement, a brick, or a workday.
import {copperDuneBrickBindings} from './copper-dune-brick-bindings.mjs';
import {createMobSourceRevision} from '../mobs/source-edit-epoch.mjs';
import {readVillageCohortPlacements} from './placement-stage.mjs';
import {inspectCombinedVillagePlacement} from './service-placement.mjs';

const legacyScope = {seed:27193, generator:'mythwrought-world-ascension-v120', site:'civ:surface-v1:27193:0:0'};
const suncutScope = {seed:32232, generator:'mythwrought-world-ascension-v120', site:'civ:surface-v1:32232:0:3'};
const suncutBScope = {seed:937901, generator:'mythwrought-world-ascension-v120', site:'civ:surface-v1:937901:-2:1'};
// Original Pack 5 columns in local Z,X order. Each digit counts consecutive
// fired brick cells down from local y=6. A dot leaves the column unbound.
// The fixture test checks every anchor, including gaps and the guard door.
const originals = [
  {
    canonicalId:'r3:barracks:desert:small:1',
    sourceVersion:'9a76bb72030012fba63166d1f085cec3c69510596168e912c263830924721da1',
    origin:[437, 11, 298],
    pairs:[
      ['599416f2d15a2e7933fc6f8746e196ac2d7e0b7928b3bb646a2a7af49dd51618',
       '5fd894f98e3a79f97e10d3344bfde249465656dc933e14f18f56337e983a3b0b'],
      ['c4112c4a85e36d5f8bce0ca54423b41620a9fe7545ce3a7c31357736a3c6e446',
       '699e4b82a873a7e3f142626caae3e7d78e5dfe7c1ddd1d6337f07643a8c94116'],
    ],
    columns:[
      '..........5552255555................',
      '.555555555..........5555555555555555',
      '.5455555555..........455555555555555',
      '.55.......5..........5............55',
      '.55.......2..........5............55',
      '.55.......2..........5............55',
      '.55.......5..........5............55',
      '.55.......5..........5............55',
      '.5555555555..........2............55',
      '.555555555...........2............55',
      '..........5..........5............55',
      '..........5..........5............55',
      '..........5..........5............55',
      '..........5..........5............55',
      '..........5..........5............55',
      '..........5..........555555555555555',
      '..........5.........5555555555555555',
      '5555555555.........5................',
      '545555555555.......5................',
      '55.........5.......5................',
      '55.........5.......5................',
      '55.........5.......5................',
      '55.........5.......5................',
      '55.........2.......5...55555555555..',
      '55.........2.......5...54555555555..',
      '55.........5.......5...55.......55..',
      '55.........5........222.2.......55..',
      '55.........5........222.2.......55..',
      '55.........5.......5...55.......55..',
      '555555555555.......5...55555555555..',
      '5555555555.........5...55555555555..',
      '..........5552255555................',
    ],
  },
  {
    canonicalId:'r3:barracks:desert:small:2',
    sourceVersion:'d515a3b8ec4b493cfca6a988516b2877a8de1ed319fae6c73f26b7854ccc6e68',
    origin:[418, 10, 280],
    pairs:[
      ['750014f6436eb7c235726cbaa8ca07b3907ac5facbf21b2473e9123acc843b10',
       'e659ffff0972acb0a9c666d63e20364df60c2372b162e34651ee2ef489b99e91'],
      ['77d58fa92526e85286075a93b5b5d33541a26b092246d23563950500ee3a3bac',
       'f1ba57d65bdb2b41179d251dde2e78e968f670787ed40bd7cd0bf26513332065'],
    ],
    columns:[
      '555555555555555225555555555555555555555555',
      '545555555555............455555555555555555',
      '55.........5............5...............55',
      '55.........5............5...............55',
      '55.........5............5...............55',
      '55.........2............5...............55',
      '55.........2............5...............55',
      '55.........5............5...............55',
      '55.........5............5...............55',
      '55.........5............5...............55',
      '555555555555............2...............55',
      '55555555555555..........2...............55',
      '..............5.........5...............55',
      '..............5.........5...............55',
      '..............5.........5...............55',
      '..............5.........5...............55',
      '..............5.........5...............55',
      '55555555555555..........5...............55',
      '54555555555555..........5...............55',
      '55...........5..........555555555555555555',
      '55...........5.........5555555555555555555',
      '55...........5.....5555...................',
      '55...........5....5.......................',
      '55...........5....5.......................',
      '55...........2....5.......................',
      '55...........2....5.........55555555555555',
      '55...........5....5.........54555555555555',
      '55...........5....5.........55..........55',
      '55...........5....5.........55..........55',
      '55...........5.....5555.....55..........55',
      '55...........5.........22222.2..........55',
      '55...........5.........22222.2..........55',
      '55...........5........5.....55..........55',
      '55...........5........5.....55..........55',
      '55555555555555........5.....55555555555555',
      '55555555555...........5.....55555555555555',
      '...........555522555555...................',
    ],
  },
];
const suncut = {...originals[1],origin:[372,10,2678],pairs:[['8855f1e28da5bb728010caffd51e35d79080104e1144c359cb072d6e6eddc45a','1cc0b49fccf9c093b75e6bc8d1bf3cc541ae169008d9aebc98add75484bdd90f']]};
const suncutB={...originals[1],origin:[-1152,11,1081],pairs:[['654f666edfec6d7bccc5279504f1bb0b87fa5ed61d4ce87f36067da389ac19c2','4eb8f718967fa25c8c9c1694050703986eef2475f63f4d2a95da3684ddf176f6']]};
const isBrick = row => row?.symbolicId==='pack5:080' && row.rotation===0 && row.variant==='hearth-running-bond';
const at = (row,[x,y,z]) => isBrick(row) && row.anchor?.length===3 &&
  row.anchor[0]===x && row.anchor[1]===y && row.anchor[2]===z;

export async function readBarracksBrickBinding(options) {
  const {seed}=options;
  const candidates=[{scope:legacyScope,sources:originals},{scope:suncutScope,sources:[suncut]},{scope:suncutBScope,sources:[suncutB]},...copperDuneBrickBindings.map(v=>({scope:v.scope,sources:[v]}))].filter(v=>v.scope.seed===seed);
  for(const {scope,sources} of candidates){const binding=await readExactBrickScope(options,scope,sources);if(binding)return binding;}
  return null;
}
async function readExactBrickScope({indexedDB,seed,generator,isCurrent,verifySelection},scope,sources) {
  const sameWorld=w=>w?.seed===scope.seed&&w.generator===scope.generator;
  const current = identity => sameWorld(identity) && identity.site===scope.site &&
    isCurrent?.()===true && verifySelection?.()===true;
  if (!sameWorld({seed,generator}) || !current(scope)) return null;
  const status = await inspectCombinedVillagePlacement({indexedDB,identity:scope,isCurrent:current,includePaving:true});
  if (!status.ok || status.receipt?.revision!==1 || status.paving?.revision!==2 ||
      status.revision<2 || !current(scope)) return null;
  const source = sources.find(item=>item.pairs.some(([placement,road])=>
    placement===status.placementSha256 && road===status.pavedStageSha256));
  if (!source) return null;
  const {request,outcome} = status.receipt;
  const plots = readVillageCohortPlacements(request.evidence,outcome);
  if (plots?.length!==1) return null;
  const [plot] = plots;
  if (plot.canonicalId!==source.canonicalId || plot.sourceVersion!==source.sourceVersion ||
      plot.turns!==0 || !plot.origin.every((v,i)=>v===source.origin[i])) return null;

  const [ox,oy,oz] = source.origin;
  const anchors = source.anchors?source.anchors.map(a=>a.map((v,i)=>v+source.origin[i])):[];
  for (const [z,line] of (source.columns??[]).entries())
    for (let x=0;x<line.length;x++)
      for (let i=0;i<Number(line[x]);i++) anchors.push([ox+x,oy+6-i,oz+z]);

  const exactAnchorKeys=new Set(anchors.map(a=>a.join(",")));
  return (world,layer)=>{
    if (world?.seed!==scope.seed || world.base?.generationProfile?.generator!==scope.generator ||
        typeof layer?.cell!=='function' || typeof world.get!=='function' || !isCurrent()) return null;
    const revision = createMobSourceRevision(world);
    let checked, intact, mounted=false;
    return record=>{
      if (!isCurrent() || !isBrick(record) || !Array.isArray(record.anchor) ||
          record.anchor.length!==3 || !record.anchor.every(Number.isSafeInteger)) return false;
      // The first refresh runs before the candidate layer is published.
      if (world.pack5Layer===layer) mounted=true;
      else if (mounted || world.pack5Layer!=null) return false;
      const [x,y,z] = record.anchor;
      if(!exactAnchorKeys.has(record.anchor.join(',')))return false;
      const epoch = revision();
      if (epoch!==checked) {
        intact=anchors.every(anchor=>at(layer.cell(anchor),anchor));
        checked=epoch;
      }
      return intact && at(layer.cell(record.anchor),record.anchor);
    };
  };
}


