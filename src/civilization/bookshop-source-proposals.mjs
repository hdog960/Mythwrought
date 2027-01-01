// Source-only bookseller proposals. Static exact rows, no predecessor lookup or authority.
const freeze = x => {
  if (x && typeof x === 'object') {
    Object.values(x).forEach(freeze);
    Object.freeze(x);
  }
  return x;
};
const records = freeze([
  {"source":{"category":"bookshop","displayName":"Bookseller","occupation":"bookseller","appearance":"aw:root-archivist","dailyTopUp":false,"intents":{"travel":["walk-to-sales-counter","return-to-stockroom"],"rest":["staff-bookshop-counter","sort-travel-volumes"]},"counterVariant":"ledger-service","itemId":"artifice:material:mountain-pass-travel-volume","key":"stoneleaf","canonicalId":"r2:bookshop:mountain:medium:01","sourceVersion":"57241157f851bad17817666aea9a791c1a4d451b7268c1213d795e559e606abf","placementSha256":"ddd6913511620c7710bd76aa8d4b3c2d6f4566321096329c9664f82419edcca1","biome":"mountain","size":"medium","settlement":"village","building":"Stoneleaf Terrace Scriptorium","extents":{"x":23,"y":12,"z":23},"frontWing":"north","stockPolicyRevision":"adventure:ad6:stoneleaf-workday-v1","floor":[{"asset":"pack1:005","variant":"lower"},59],"floorSymbol":["pack1:005","pack2:013"],"entrance":[11,2,0],"publicCell":[12,2,5],"customerCourse":[[11,2,1],[11,2,2],[11,2,3],[11,2,4],[11,2,5],[12,2,5]],"route":[[16,2,4],[16,2,5],[15,2,5],[14,2,5]]},"counter":{"at":[13,2,5],"asset":"pack5:086","orientation":1,"variant":"ledger-service","authoredUse":"sales-counter"},"stock":{"at":[17,2,4],"asset":"pack5:087","orientation":1,"variant":"curio-arcade","authoredUse":"bookcase-stack"},"access":[{"door":[11,2,0],"facing":"north","sill":"pack1:005","course":[[11,2,1],[11,2,2],[11,2,3],[11,2,4],[11,2,5],[12,2,5]]}],"fixtures":[{"at":[3,2,4],"asset":"pack5:087","orientation":3,"variant":"curio-arcade","authoredUse":"bookcase-stack"},{"at":[5,2,4],"asset":"pack5:087","orientation":3,"variant":"curio-arcade","authoredUse":"bookcase-stack"},{"at":[17,2,4],"asset":"pack5:087","orientation":1,"variant":"curio-arcade","authoredUse":"bookcase-stack"},{"at":[19,2,4],"asset":"pack5:087","orientation":1,"variant":"curio-arcade","authoredUse":"bookcase-stack"},{"at":[13,2,5],"asset":"pack5:086","orientation":1,"variant":"ledger-service","authoredUse":"sales-counter"},{"at":[3,2,7],"asset":"pack5:087","orientation":0,"variant":"curio-arcade","authoredUse":"bookcase-stack"},{"at":[5,2,7],"asset":"pack5:087","orientation":0,"variant":"curio-arcade","authoredUse":"bookcase-stack"},{"at":[17,2,7],"asset":"pack5:087","orientation":0,"variant":"curio-arcade","authoredUse":"bookcase-stack"},{"at":[19,2,7],"asset":"pack5:087","orientation":0,"variant":"curio-arcade","authoredUse":"bookcase-stack"},{"at":[3,2,14],"asset":"pack4:057","orientation":0,"authoredUse":"archive-stock"},{"at":[5,2,14],"asset":"pack4:057","orientation":0,"authoredUse":"archive-stock"},{"at":[3,2,16],"asset":"pack4:057","orientation":0,"authoredUse":"archive-stock"},{"at":[5,2,16],"asset":"pack4:057","orientation":0,"authoredUse":"archive-stock"}],"stockRowsSha256":"7f657704936dbc971b4cf92b311ee44d2c78d4a57326c160c24ce23961f33290"},
]);
export const proposedBookshops = Object.freeze(records.map(q => q.source));
const same = (a,b) => JSON.stringify(a) === JSON.stringify(b);
const neighbor = (a,b) => a[1]===b[1] && Math.abs(a[0]-b[0])+Math.abs(a[2]-b[2])===1;
const at = v => [v.x,v.y,v.z];
const faces = [[0,1],[-1,0],[0,-1],[1,0]];
// Called only after prepareReviewedGeneralStore has authenticated the full source bytes.
// A caller's role, dimensions, route, or edited version cannot supply a registration.
export async function prepareBookshopRole(source, blueprint, resolveAsset) {
  const pin=records.find(p=>p.source===source);
  if (!pin || blueprint.id!==source.canonicalId) return null;
  const text=JSON.stringify(blueprint);
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));
  if (Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('')!==source.sourceVersion ||
      text!==JSON.stringify(blueprint)) return null;
  const cells=new Map(blueprint.voxels.map(v=>[at(v).join(),v]));
  const overrides=new Map((blueprint.nativeMaterialOverrides??[]).map(v=>[v.at.join(),v.asset]));
  const floor=([x,y,z])=>{
    const id=[x,y-1,z].join(), cell=cells.get(id);
    return cell?.kind==='floor' ? overrides.get(id)??cell.material : null;
  };
  const empty=([x,y,z])=>!cells.has([x,y,z].join())&&!cells.has([x,y+1,z].join());
  const clear=p=>empty(p)&&[].concat(source.floor).some(f=>
    (typeof f==='number'?(f===4?'live:wood':f===59?'pack2:013':null):f.asset)===floor(p));
  const course=path=>path.length>0 && new Set(path.map(p=>p.join())).size===path.length &&
    path.every((p,i)=>clear(p)&&(!i||neighbor(path[i-1],p)));
  const {counter,stock,access,fixtures}=pin;
  const [x,y,z]=counter.at,[dx,dz]=faces[counter.orientation];
  if (!course(source.route)||!same(source.publicCell,[x+dx,y,z+dz])||
      !neighbor(source.route.at(-1),counter.at)||!neighbor(source.route[0],stock.at)||
      !same(source.customerCourse,access[0].course)||!same(source.entrance,access[0].door)) return null;
  const doors=blueprint.openings.filter(o=>o.type==='entrance');
  if (doors.length!==access.length) return null;
  for (const [i,a] of access.entries()) {
    if (!same(at(doors[i]),a.door)||!empty(a.door)||floor(a.door)!==a.sill||
        !course(a.course)||!neighbor(a.door,a.course[0])||!same(a.course.at(-1),source.publicCell)||
        a.course.some(p=>same(p,source.route.at(-1)))) return null;
    if (source.paired) {
      const street=source.paired.corridors[i];
      if (!same(source.paired.publicCourses[i].route,[a.door,...a.course])||
          street.clearSourceColumns.some(([u,v])=>[0,1,2,3].some(h=>cells.has([u,h,v].join())))) return null;
    }
  }
  const verified=[];
  for (const f of fixtures) {
    const v=cells.get(f.at.join()), fitted=blueprint.localBearings.scout4Choices?.find(t=>same(t.at,f.at));
    if (v?.kind!=='fixture'||v.material!==f.asset||(v.role??v.purpose)!==f.authoredUse||
        (fitted?.orientation??v.orientation??0)!==f.orientation||
        (fitted?.variant??v.physicalVariant)!==f.variant) return null;
    verified.push(f.asset.startsWith('pack4:')?
      {...f,numericId:resolveAsset(f.asset,{orientation:f.orientation}).numericId}:f);
  }
  const role={...source,turns:0,registryGeneration:'civ-'+source.key+'-clerk-v1',publicShift:0,fixtures:verified};
  return {canonicalId:source.canonicalId,sourceVersion:source.sourceVersion,
    choices:verified.filter(f=>f.asset.startsWith('pack5:')),skip:[],moves:[],supports:[],
    ...(source.paired?{doors:source.paired.doors}:{}),role,authority:false};
}
