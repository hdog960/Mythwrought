const arcadeMounts = {
  "r2:pet-shop:temperate:medium:02": {"previous":"0e1be08024b67932471da39e3c96e6557ef9a4fb6c200d288343108bb04394ee","fromAt":[14,8,3],"toAt":[6,5,4],"support":"pack2:015"},
  "r2:potion-shop:desert:small:01": {
    "previous": "985e283774d3a9896b529fdec4d320689d1c75c615a5717083fbc1e67e0f58c6",
    "fromAt": [
      8,
      6,
      3
    ],
    "toAt": [
      12,
      5,
      4
    ],
    "support": "pack2:015"
  }
};
function pairedPenLamp(b, choices) {
  const moved = choices.filter(c => c.mountAt);
  const owner = arcadeMounts[b.id];
  if (!moved.length && !owner) return;
  const c = moved[0];
  const same = (a,b) => JSON.stringify(a) === JSON.stringify(b);
  const find = p => b.voxels.find(v => same([v.x,v.y,v.z],p));
  if (!owner || moved.length !== 1 || b.localBearings?.source !== owner.previous ||
      c.asset !== 'pack4:035' || !same(c.at,owner.fromAt) || !same(c.mountAt,owner.toAt))
    throw Error('Wrong arcade lantern owner');
  const lamp = find(c.at), [x,y,z] = c.mountAt, base = find([x,y-1,z]);
  if (lamp?.material !== c.asset || lamp.kind !== 'decor' || lamp.role !== 'suspended-light-no-emission' ||
      base?.kind !== 'wall' || base.material !== owner.support || find(c.mountAt) ||
      b.openings.some(t => t.x === x && t.z === z && y >= t.y && y < t.y + t.clearHeightCells))
    throw Error('Wrong arcade lantern seat');
  return c;
}

const exactMultiRoofOwners=[{"id":"r2:tailor:desert:small:04","previous":"7a3965a677af2a16c75e3fa944e1c086663a2171701fa906f064e997c4584208","source":"1e5d329e5dc6e53cb9d7513f0ef634dc7676d07b84b3c0b42b1f199db9ac1d9d","sections":[["wave13-tailor-desert-individual-supported-mass-9",67,90,44,56,3,50],["wave13-tailor-desert-individual-supported-mass-8",17,34,42,56,1,98],["wave13-tailor-desert-individual-supported-mass-12",42,69,10,18,1,134]],"count":282,"course":646},{"id":"r2:temple:desert:large:05","previous":"0342e01ea2466fedd9254b2b4eaf85edf8f3636e66b3ec10a5d825a90a65a494","source":"6150be803fe7fa961e37aa818add4258b4886ae8e205824a8a6860ba8883fa62","sections":[["wave9-temple-desert-architectural-ridge-8-5",23,40,57,58,3,36],["wave9-temple-desert-architectural-ridge-4-5",43,46,11,12,3,8],["wave9-temple-desert-architectural-ridge-7-5",56,60,19,40,3,110],["wave9-temple-desert-architectural-ridge-5-5",27,38,37,42,-1,72]],"count":226,"course":419},{"id":"r2:temple:temperate:medium:05","previous":"87bea0482a6fdfcc44948f38b4d8522c28013f31c0b67c7aa56c41aa14052843","source":"70c76a9a3364cc28e598a0a3b4c7a939ca07435f6c84c1588f4fa8c9c896a230","sections":[["wave12-temple-temperate-original-bearing-7",15,23,65,79,-2,99],["wave12-temple-temperate-original-bearing-9",42,61,76,98,4,428],["wave12-temple-temperate-original-bearing-11",21,46,50,58,-2,90],["wave12-temple-temperate-original-bearing-6",24,39,45,85,-2,614]],"count":1231,"course":690}];
function scoutMultiRoof(b,profile){const d=profile.roofSeam,owner=exactMultiRoofOwners.find(x=>x.id===b.id);if(!owner||profile.id!==b.id||profile.source!==owner.previous||d.from!==owner.previous||JSON.stringify(d.sections)!==JSON.stringify(owner.sections)||d.count!==owner.count||d.course.length!==owner.course||JSON.stringify(b.localBearings)!==JSON.stringify(profile))throw Error('Wrong exact section roof owner');const counts=d.sections.map(()=>0),coord=v=>[v.x,v.y,v.z],key=(...a)=>a.join(','),cells=b.voxels.map(v=>{const hits=d.sections.map((s,i)=>({s,i})).filter(({s})=>v.kind==='roof'&&v.roofProfile===s[0]&&v.x>=s[1]&&v.x<=s[2]&&v.z>=s[3]&&v.z<=s[4]);if(hits.length>1)throw Error('Overlapping exact roof sections');if(!hits.length)return v;const {s,i}=hits[0];counts[i]++;return {...v,y:v.y-s[5]};});if(JSON.stringify(counts)!==JSON.stringify(d.sections.map(s=>s[6]))||counts.reduce((a,b)=>a+b,0)!==d.count)throw Error('Wrong exact roof section size');const by=new Map(cells.map(v=>[key(...coord(v)),v]));if(by.size!==cells.length)throw Error('Occupied roof section');const laps=[];for(const v of cells){if(v.kind!=='roof'||by.has(key(v.x,v.y-1,v.z)))continue;if([[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dz])=>{const n=by.get(key(v.x+dx,v.y-1,v.z+dz));return n?.kind==='roof'&&n.material===v.material}))laps.push({x:v.x,y:v.y-1,z:v.z,material:v.material,kind:v.kind,roofProfile:v.roofProfile});}if(JSON.stringify(laps.map(coord))!==JSON.stringify(d.course))throw Error('Changed exact section roof overlap');return cells.concat(laps);}
const exactRoofOwners=[{"id":"r2:tailor:snow:medium:04","previous":"bb182bbe542c9612717b61adf3a33e2890a0faa6dc183bc96a8279c15689bc08","source":"54e741026dcbd0fd8192fc731b33e2d40d6713b07919a4d8bc104012f16f291c","roof":"tailor-snow-unique-wave3-mass-low-fork","drop":2,"count":126,"course":174,"cross":false},{"id":"r2:theater:desert:medium:03","previous":"b428634210d4cc9e9d094528f438f18323db08ddffd5c8763c04be6dbbd3e9c7","source":"83beb917e2a680a03d15f90b0a9e33e404b4067c3cdbd6bca4cf7d5c0eee33e5","roof":"wave5-theater-desert-5-independent-roof","drop":2,"count":68,"course":236,"cross":false},{"id":"r2:tailor:enchanted-forest:medium:04","previous":"036050471db0b266ba52f0d04ccbd0120901f4667d9de160b59414f49cf13062","source":"72794ea6530e301f01a5410a09b175f970147a97c1b63b84eb571bed1b2e3419","roof":"wave7-original-forest-tailor-east-cutting-wing","drop":2,"count":127,"course":293,"cross":true},{"id":"r2:tailor:temperate:small:04","previous":"02a031f7dac69a531d58947baf5193447f5e80838b3cbbe44f605401f4fc59fd","source":"f538eb12d881c455e48120dc7f09a0cd4c48efe14deda23ca2d14df91545e3fc","roof":"wave10-tailor-temperate-ridge-6-bearing","drop":3,"count":290,"course":279,"cross":true},{"id":"r2:theater:temperate:small:03","previous":"438125568319e889022acecac3751fa8a86ebd38cde81f571311b5a7bd30572e","source":"3459a6a2e9346579a1b17a02da6cf9c687268b847db39ba8cc62bcd557b1cbcc","roof":"wave10-theater-temperate-ridge-5-bearing","drop":1,"count":340,"course":363,"cross":true},{"id":"r2:temple:snow:medium:05","previous":"ce6abbf20669575d5a40a531a510da7926568c81681a07b4eb98db66b0a6d19f","source":"f4280c614b2d46aee4c4cb944ab3d37d1cb84f454f3e7f2b86948ec3dfd342a7","roof":"wave5-temple-snow-5-independent-roof","drop":-1,"count":72,"course":219,"cross":true}];
export function scoutTradeVoxels(b,profile){if(!profile?.roofSeam)return b.voxels;if(profile.roofSeam.sections)return scoutMultiRoof(b,profile);const {from,roof,count,drop,course}=profile.roofSeam,key=(x,y,z)=>[x,y,z].join(','),occupied=new Set();let moved=0;const owner=exactRoofOwners.find(q=>q.id===b.id);if(!owner||b.id!==profile.id||from!==profile.source||owner.previous!==from||owner.roof!==roof||owner.drop!==drop||owner.count!==count||owner.course!==course.length||JSON.stringify(b.localBearings)!==JSON.stringify(profile))throw Error('Changed exact step roof owner');const cells=b.voxels.map(v=>{const shift=v.kind==='roof'&&(roof?v.roofProfile===roof:v.y>=17);if(shift)moved++;const row=shift?{...v,y:v.y-drop}:v,k=key(row.x,row.y,row.z);if(occupied.has(k))throw Error('Occupied step roof');occupied.add(k);return row;});if(moved!==count)throw Error('Changed exact step roof size');const by=new Map(cells.map(v=>[key(v.x,v.y,v.z),v])),laps=[];for(const{x,y,z,kind,material,roofProfile}of cells){if(kind!=='roof'||occupied.has(key(x,y-1,z)))continue;if([[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dz])=>{const row=by.get(key(x+dx,y-1,z+dz));return row?.kind==='roof'&&row.material===material&&(owner.cross||row.roofProfile===roofProfile||roofProfile===roof)}))laps.push({x,y:y-1,z,material,kind,roofProfile});}if(JSON.stringify(laps)!==JSON.stringify(course))throw Error('Changed exact roof overlap');return cells.concat(laps);}
export function scoutTradeMount(b,choices){if(arcadeMounts[b.id])return pairedPenLamp(b,choices);const moved=choices.filter(c=>c.mountAt);if(!moved.length)return;
 if(b.id==='r2:tailor:enchanted-forest:medium:01'){const mount=moved[0],at=(v,y)=>v.x===20&&v.y===y&&v.z===3;if(b.localBearings?.source!=="e9009971860c824176e4b29481b9186d1bc5af64bf3a5bb9c9ff2c065725cb33"||JSON.stringify(b.localBearings.scout4Choices)!==JSON.stringify(choices)||moved.length!==1||mount.asset!=='pack4:061'||mount.at.join()!=='20,2,3'||mount.mountAt.join()!=='20,6,3'||mount.authoredUse!=='shop-banner'||!b.voxels.some(v=>at(v,2)&&v.material===mount.asset&&v.role==='shop-banner')||!b.voxels.some(v=>at(v,7)&&v.material==='pack3:026'&&v.kind==='roof')||b.voxels.some(v=>at(v,v.y)&&v.y>2&&v.y<7))throw Error('Invalid exact fitted banner mount');return mount;}
 const floorMount=[["r2:pet-shop:temperate:small:05","7bcabd0eea71b0cd69e7d624a22125f7de12132f0ca4883a77e56e4801af42ae",26,11],["r2:potion-shop:temperate:small:01","fc39da2608ce50c32c5ec2997ee1f43749fc4568f8971dcb6d59c5187947e8ae",21,12]].find(t=>t[0]===b.id);
 if(floorMount){
  const [,previous,x,y]=floorMount,[c]=moved,at=(v,i,h,j)=>v.x===i&&v.y===h&&v.z===j;
  const room=b.rooms[0].bounds;
  if(moved.length!==1||b.localBearings?.source!==previous||JSON.stringify(b.localBearings.scout4Choices)!==JSON.stringify(choices)||
     c.asset!=='pack4:035'||c.at.join()!==[x,y,5].join()||c.mountAt.join()!==[x-1,2,5].join()||
     !b.voxels.some(v=>at(v,x,y,5)&&v.material===c.asset&&v.kind==='decor'&&v.role==='noninteractive-market-lantern')||
     !b.voxels.some(v=>at(v,x-1,1,5)&&v.kind==='floor'&&v.material==='pack2:013')||
     b.voxels.some(v=>at(v,x-1,2,5))||b.rooms.some(r=>r.access?.join()===[x-1,5].join())||
     x-1<room.x0||x>room.x1||5<room.z0||5>room.z1||b.openings.some(v=>v.type==='entrance'&&v.x===x-1))
   throw Error('Wrong shop lantern floor seat');
  return c;
 }
 if(b.id==='r2:potion-shop:enchanted-forest:small:05'){const [c]=moved,at=(v,x,y,z)=>v.x===x&&v.y===y&&v.z===z;if(moved.length!==1||b.localBearings?.source!=="4b395c5995e09d937be9ffb6514f6358c144e71efaa32791fce81cbc7dd75c34"||JSON.stringify(b.localBearings.scout4Choices)!==JSON.stringify(choices)||c.asset!=='pack4:035'||c.at.join()!=='23,14,5'||c.mountAt.join()!=='22,2,5'||!b.voxels.some(v=>at(v,23,14,5)&&v.material===c.asset&&v.kind==='decor'&&v.role==='noninteractive-market-lantern')||!b.voxels.some(v=>at(v,22,1,5)&&v.kind==='floor'&&v.material==='pack2:013')||b.voxels.some(v=>at(v,22,2,5))||b.rooms.some(r=>r.access?.join()==='22,5'))throw Error('Wrong exact Thornbrook lamp mount');return c;}const[c]=moved,at=(v,x,y,z)=>v.x===x&&v.y===y&&v.z===z;if(moved.length!==1||b.id!=='r2:pet-shop:snow:small:04'||b.localBearings?.source!=="f1759968bf65fa45f72361e06a395a345d43188bb36a26cfcdb4439846595c06"||JSON.stringify(b.localBearings.scout4Choices)!==JSON.stringify(choices)||c.asset!=='pack4:035'||c.at.join()!=='21,10,5'||c.mountAt.join()!=='20,2,5'||!b.voxels.some(v=>at(v,21,10,5)&&v.material===c.asset&&v.kind==='decor'&&v.role==='noninteractive-market-lantern')||!b.voxels.some(v=>at(v,20,1,5)&&v.kind==='floor'&&v.material==='pack2:013')||b.voxels.some(v=>at(v,20,2,5))||b.rooms.some(r=>r.access?.join()==='20,5'))throw Error('Wrong exact Icepine lantern mount');return c;}
export function scoutTradeRows(b, choices) {
  const banner=scoutTradeMount(b,choices);
  const by = new Map(choices.map(c => [c.at.join(), c]));
  const native = new Map(b.nativeMaterialOverrides?.map(c => [c.at.join(), c.asset]));
  return scoutTradeVoxels(b,b.localBearings).map(({x,y,z,material,kind:role,orientation,physicalVariant}) => {
    const at = [x,y,z], c = by.get(at.join()), asset = native.get(at.join()) ?? material;
    if (c && c.asset !== asset) throw Error('Mismatched fitted trade cell');
    const yaw = c?.orientation ?? orientation, variant = c?.variant ?? physicalVariant;
    return {at:banner&&banner===c?banner.mountAt:at,asset,role,...(yaw !== undefined && {orientation:yaw}),...(variant !== undefined && {variant})};
  });
}
