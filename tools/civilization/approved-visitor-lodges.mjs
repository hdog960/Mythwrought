import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';

// Exact visitor-access declarations. A match cannot assign a service, reserve
// land, or stand in for mounted and installed proof of a particular site.
const sha=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
function frozen(value){
  if(value && typeof value==='object') {
    for(const v of Object.values(value))frozen(v);
    Object.freeze(value);
  }
  return value;
}

export const approvedVisitorLodges=frozen([
  {
    key:'glimmerhook',
    canonicalId:'r1:fishing-lodge:enchanted-forest:medium:001',
    sourceVersion:'86bef3f97491a24e118008dfce800268126cc74db8dc88e287f982b36fa371f3',
    placementContractSha256:'4e6c1a15057410eb42db2010c4a771b4ab88f2db8b25baebe55219e3d8f979a5',
    entrance:[13, 1, 1],
    fixtureAsset:'live:wood',
    fixtures:[
      ['nonworking-fish-smoking-rack',[6, 1, 5]],
      ['dry-reed-net-cabinet',[22, 1, 6]],
      ['hanging-cordage-no-crafting',[14, 1, 17]],
      ['unlit-marsh-buoy',[20, 1, 28]],
    ],
    rooms:[
      ['wide-crossbeam-boatkeepers-gathering',[13, 1, 5]],
      ['narrow-reed-drying-spine',[14, 1, 16]],
      ['east-projecting-signal-and-storage',[21, 1, 28]],
    ],
  },
  {
    key:'highcrag',
    canonicalId:'r1:fishing-lodge:mountain:medium:001',
    sourceVersion:'025c51fdbe9e158c25198f82e66b3f96b2126b0d9cc227e30b282fd586e91209',
    placementContractSha256:'9a3e25a948482a616ade01c9187acdcc3258ad5ec7a0723d2638cdf21db484d9',
    entrance:[12, 1, 1],
    fixtureAsset:'live:wood',
    fixtures:[
      ['rope-drying-rack',[7, 1, 5]],
      ['cliff-fishing-ledger',[20, 1, 5]],
      ['dry-hookline-shell',[5, 1, 15]],
      ['lookout-stone-bench',[8, 1, 25]],
      ['empty-landing-bucket',[13, 1, 26]],
    ],
    rooms:[
      ['wide-cliff-receiving-room',[12, 1, 5]],
      ['narrow-vertical-hook-drying-wing',[5, 1, 16]],
      ['offset-lookout-and-tackle-landing',[9, 1, 25]],
    ],
  },
  {
    key:'rimecurrent',
    canonicalId:'r1:fishing-lodge:snow:small:004',
    sourceVersion:'f60a2b13b8f6b59f996b93ad8e281ac0edc7544ba8e5f6812b1f906f1aab00ad',
    placementContractSha256:'86e05211e0abedd1ba24ead87a22f440c7781c87ee4bec855d47c8ec07087d36',
    entrance:[26, 1, 2],
    fixtureAsset:'pack4:059',
    fixtures:[
      ['wave11-fishing-lodge-inert-architectural-element-0',[22, 1, 6]],
      ['wave11-fishing-lodge-inert-architectural-element-1',[9, 1, 14]],
      ['wave11-fishing-lodge-inert-architectural-element-2',[34, 1, 15]],
      ['wave11-fishing-lodge-inert-architectural-element-3',[14, 1, 28]],
      ['wave11-fishing-lodge-inert-architectural-element-4',[7, 1, 38]],
      ['wave11-fishing-lodge-inert-architectural-element-5',[38, 1, 36]],
      ['wave11-fishing-lodge-inert-architectural-element-6',[23, 1, 47]],
    ],
    rooms:[
      ['entrance and public passage',[26, 1, 7]],
      ['western working zone',[38, 1, 18]],
      ['eastern special chamber',[25, 1, 26]],
      ['rear protected stores',[9, 1, 41]],
    ],
  },
]);

export function approvedVisitorLodge(id,version){
  return approvedVisitorLodges.find(r=>r.canonicalId===id && r.sourceVersion===version);
}

export function requireVisitorLodge(source,contractOrDigest){
  const row=approvedVisitorLodge(source.id,sha(source));
  assert(row,'Unreviewed visitor lodge source or changed source version');
  assert(contractOrDigest && (typeof contractOrDigest==='string'?contractOrDigest:sha(contractOrDigest))===
    row.placementContractSha256,'Visitor lodge placement contract mismatch');
  assert(source.category==='fishing-lodge' && source.worldPlacement===false && source.liveIntegration===false);
  assert(source.placements.every(c=>!c.operational&&!c.workingMechanics),'Functional source needs a service receiver');
  const exhibits=source.placements.filter(p=>p.role==='furnishing');
  assert(exhibits.every(c=>c.asset===row.fixtureAsset && c.workingMechanics===false));
  assert.deepEqual(exhibits.map(p=>[p.purpose,p.at]),row.fixtures,'Visitor lodge furnishings differ');
  const walkable=new Set(source.walkable.map(p=>p.join()));
  const entrances=source.portals.filter(p=>p.from==='outside');
  assert.deepEqual(entrances.map(p=>p.at),[row.entrance]);
  assert(source.portals.every(p=>p.passable===true&&p.at[1]===1&&walkable.has(p.at.join())));
  assert.deepEqual(source.rooms.map(r=>r.id),row.rooms.map(([id])=>id));
  for(const [i,[,at]] of row.rooms.entries()){
    const room=source.rooms[i];
    assert(walkable.has(at.join()) && at.every((v,j)=>v>=room.min[j]&&v<room.max[j]),
      'Visitor stop outside authored walkable room');
  }
  return row;
}

// Local player centres. All room stops are from the individually mounted
// courses. Apertures outside a room course still need separate native proof.
export function visitorLodgeStops(source){
  const row=approvedVisitorLodge(source.id,sha(source));
  assert(row,'Unreviewed visitor lodge source or changed source version');
  return row.rooms.map(([, [x,y,z]])=>[x+.5,y,z+.5]);
}
