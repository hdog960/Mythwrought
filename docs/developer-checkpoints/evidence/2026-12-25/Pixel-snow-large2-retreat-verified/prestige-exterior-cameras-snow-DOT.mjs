// Developer-only seat ordering. Predictions grant no draw, screenshot or gameplay credit.
import {physicalRegionAt} from '../../src/world-height.mjs';
import {collides, raycast} from '../../src/voxel.mjs';
import {predictStockView, stockCamera} from '../../tests/helpers/civ-prestige-visual-views.mjs';

const sides = {north:[0,-1], east:[1,0], south:[0,1], west:[-1,0]};
const point = (p, check) => Array.isArray(p) && p.length === 3 && p.every(check);
function bounds(rows) {
  if (!rows.length || !rows.every(r => point(r.at, Number.isSafeInteger) && typeof r.role === 'string'))
    throw Error('Expected exact mounted source cells and roles');
  return [0,1,2].map(i => {
    const cells = rows.map(r => r.at[i]);
    return [Math.min(...cells), Math.max(...cells)+1];
  });
}
const grounded = (world, [x,y,z]) => !collides(world,x+.5,y+.01,z+.5) && collides(world,x+.5,y-.04,z+.5);

export function exteriorCandidates(world, rows, {facings=Object.keys(sides)}={}) {
  const limits = bounds(rows), base = limits[1][0];
  const target = limits.map(([a,b]) => (a+b)/2), [cx,,cz] = target;
  const width = limits[0][1]-limits[0][0], depth = limits[2][1]-limits[2][0];
  const views = [];
  for (const face of facings) {
    const [dx,dz] = sides[face];
    for (const gap of [8,12,18,24,32,40,48]) for (const offset of [0,-.36,.36,-.65,.65,-.9,.9]) {
      const x = Math.floor(cx+dx*(width/2+gap)+dz*width*offset);
      const z = Math.floor(cz+dz*(depth/2+gap)-dx*depth*offset);
      for (let y=base+24; y>=base-18; y--) {
        const seat = [x,y,z];
        if (!grounded(world,seat)) continue;
        views.push({label:face+'@'+seat.join(),seat,target});
        break;
      }
    }
  }
  return views;
}

// Stock raycast handles terrain, Pack 2, Pack 3 and Manual 1/4. Pack 5 has
// its own shape ray which checks the same terrain and overlay occlusion.
function firstHit(world, eye, direction) {
  const limit = Math.hypot(...direction)+1;
  const solid = raycast(world,eye,direction,limit,{includeNaturalPack2Water:true});
  const fixture = world.pack5Layer?.raycast(eye,direction,solid?.distance ?? limit);
  return fixture?.cell ?? solid?.hit;
}

export function rankExteriorCameras(world, rows, views=exteriorCandidates(world,rows), {aspect=16/9}={}) {
  if (!Number.isFinite(aspect) || aspect<=0) throw Error('Invalid camera aspect');
  const [xs,,zs] = bounds(rows), result = [];
  const roles = new Map(rows.map(({at,role}) => [at.join(),
    /roof|pitched-annex/.test(role) ? 'roof' : /wall|facade/.test(role) ? 'wall' : null]));
  for (const view of views) {
    const {seat,target} = view;
    if (!point(seat,Number.isSafeInteger) || !point(target,Number.isFinite) || !grounded(world,seat)) continue;
    const {yaw,pitch,camera:{eye,forward,right,up,tan}} = stockCamera(seat,target,aspect);
    const [x,,z] = eye;
    if (Math.max(xs[0]-x,x-xs[1],zs[0]-z,z-zs[1]) < 3) continue;
    const {visible,ineligible} = predictStockView(world,rows,{seat,target,aspect});
    const requested = new Set(visible.filter(k=>!ineligible.includes(k)));
    const center = firstHit(world,eye,target.map((n,i)=>n-eye[i]));
    if (!center || !roles.has(center.join()) || !requested.has(physicalRegionAt(...center).key)) continue;
    // One near sample per role per screen bin. Only the actual first hit counts.
    const rays = new Map(), hits = {wall:new Set(),roof:new Set()};
    for (const {at} of rows) {
      const role = roles.get(at.join());
      if (!role) continue;
      const d = at.map((n,i) => n+.5-eye[i]), dot = v => d[0]*v[0]+d[1]*v[1]+d[2]*v[2];
      const depth = dot(forward);
      if (depth <= 0) continue;
      const u = dot(right)/(depth*tan*aspect), v = dot(up)/(depth*tan);
      if (Math.max(Math.abs(u),Math.abs(v)) > .95) continue;
      const bin = [role,Math.floor((1+u)*3),Math.floor((1+v)*2)].join();
      if (!rays.has(bin) || depth < rays.get(bin).depth) rays.set(bin,{depth,d});
    }
    let blocked=0, unselected=0, misses=0;
    for (const {d} of rays.values()) {
      const at = firstHit(world,eye,d), key = at?.join(), role = roles.get(key);
      if (!at) {misses++; continue;}
      if (!roles.has(key)) {blocked++; continue;}
      if (!requested.has(physicalRegionAt(...at).key)) {unselected++; continue;}
      if (role) hits[role].add(key);
    }
    const facade = hits.wall.size, roof = hits.roof.size;
    if (facade >= 2 && roof && !blocked && !unselected) result.push({...view,exterior:{eye,yaw,pitch,facade,roof,rays:rays.size,
      visible:visible.length,ineligible,center,blocked,unselected,misses,wallCells:[...hits.wall],roofCells:[...hits.roof],
      score:facade+roof+Math.min(facade,roof)}});
  }
  return result.sort((a,b) => b.exterior.score-a.exterior.score);
}

