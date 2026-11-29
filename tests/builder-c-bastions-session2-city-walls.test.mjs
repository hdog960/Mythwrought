import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderCSession2CityWalls,BASTION_CITY_WALL_PLANS} from '../src/building-pool/builder-c-bastions/session2-city-walls.mjs';
import {validateBlueprint} from '../src/building-pool/roadmap-3b/contract.mjs';
import {ASSET_CATALOG} from '../src/building-pool/roadmap-3b/assets.mjs';
import {resolvePack4BuilderBlueprint} from '../src/block-packs/pack-4/builder-handoff.mjs';
const bs=getBuilderCSession2CityWalls();
assert.equal(bs.length,2);
assert.equal(bs[0].id,'r3:city-wall:temperate:large:1');
assert.equal(bs[1].id,'r3:city-wall:snow:large:3');
assert.equal((1-1+0+2)%4,2);assert.equal((3-1+2+2)%4,2);
for(let i=0;i<bs.length;i++)test('Closed gated perimeter and connected walkable battlements '+bs[i].id,()=>{
 const b=bs[i],p=BASTION_CITY_WALL_PLANS[i],cells=b.modules.flatMap(m=>m.cells),K=(x,y,z)=>[x,y,z].join(','),occ=new Set(cells.map(c=>c.slice(0,3).join(','))),by=new Map(b.navigation.nodes.map(n=>[n.id,n]));
 assert.equal(occ.size,cells.length);assert.equal(b.openings.length,2);assert.equal(b.activated,false);assert.ok(b.spaces.some(s=>s.kind==='battlement'));assert.equal(b.spaces.filter(s=>s.kind==='wall-run').length,p.path.length-1);
 for(const c of b.clearances)for(let x=c.x;x<c.x+c.width;x++)for(let z=c.z;z<c.z+c.depth;z++){assert.ok(occ.has(K(x,c.y-1,z)),'clearance support '+K(x,c.y-1,z));for(let y=c.y;y<c.y+c.height;y++)assert.ok(!occ.has(K(x,y,z)),'obstruction '+K(x,y,z));}
 // A two-column route has two x columns, not an extra forward z cell on stair transitions.
 for(const e of b.navigation.edges){const a=by.get(e.from),z=by.get(e.to);assert.ok(a.x===z.x||a.z===z.z);if(e.kind==='stair'){assert.equal(Math.abs(a.z-z.z),1);assert.equal(z.y-a.y,1);continue;}for(let x=Math.min(a.x,z.x);x<=Math.max(a.x,z.x)+1;x++)for(let zz=Math.min(a.z,z.z);zz<=Math.max(a.z,z.z);zz++){assert.ok(occ.has(K(x,a.y-1,zz)),'edge support '+e.from+' '+e.to+' '+K(x,a.y-1,zz));for(let y=a.y;y<a.y+3;y++)assert.ok(!occ.has(K(x,y,zz)),'edge obstruction '+e.from+' '+e.to+' '+K(x,y,zz));}}
 assert.equal(b.modules.find(m=>m.role==='stair').cells.length,p.steps*2);for(let j=0;j<p.steps;j++)for(let x=p.run;x<p.run+2;x++)for(let y=0;y<=j+1;y++)assert.ok(occ.has(K(x,y,8+j)));
 for(let i=0;i<p.path.length-1;i++)assert.ok(b.navigation.edges.some(e=>e.from==='perimeter-'+i&&e.to==='perimeter-'+((i+1)%(p.path.length-1))));
 const shelters=b.spaces.filter(s=>s.kind==='covered-sentry');assert.equal(shelters.length,2);assert.ok(shelters[0].bounds.x+shelters[0].bounds.width<shelters[1].bounds.x,'separate shelters');const second=shelters[1].bounds;const roof=new Set(b.modules.find(m=>m.role==='second-shelter-roof').cells.map(c=>c.slice(0,3).join(',')));assert.equal(b.modules.find(m=>m.role==='second-shelter-pillar').cells.length,12,'four full piers');for(let x=second.x;x<second.x+second.width;x++)for(let z=second.z;z<second.z+second.depth;z++)assert.ok(roof.has(K(x,second.y+3,z)),'second roof '+K(x,second.y+3,z));assert.ok(b.navigation.edges.some(e=>e.from==='north-junction'&&e.to==='second-sentry'),'second shelter access');
 if(p.secondRun!==undefined){
 assert.ok(Math.abs(p.secondRun-p.run)>6);
 assert.equal(b.modules.find(m=>m.role==='second-stair').cells.length,p.steps*2);
 for(let j=0;j<p.steps;j++)for(let x=p.secondRun;x<p.secondRun+2;x++)for(let y=0;y<=j+1;y++)assert.ok(occ.has(K(x,y,8+j)),'alternate stair support');
 assert.ok(b.spaces.some(s=>s.id==='alternate-stair-landing'));
 const adj=new Map(b.navigation.nodes.map(n=>[n.id,[]]));
 for(const e of b.navigation.edges){if(e.from==='stair-base'||e.to==='stair-base'||e.from.startsWith('step-')||e.to.startsWith('step-')||e.from==='landing'||e.to==='landing'||e.from==='bridge-turn'||e.to==='bridge-turn')continue;adj.get(e.from).push(e.to);adj.get(e.to).push(e.from);}
 const seen=new Set(['outer-gate']),q=['outer-gate'];for(let j=0;j<q.length;j++)for(const v of adj.get(q[j]))if(!seen.has(v)){seen.add(v);q.push(v);}assert.ok(seen.has('alternate-landing')&&seen.has('perimeter-1')&&seen.has('second-sentry')&&seen.has('provision-end')&&seen.has('annex-end')&&seen.has('command-end'),'alternate route with primary ascent and landing bridge removed');
 }else assert.ok(!b.modules.some(m=>m.role==='second-stair'));
 if(p.size==='medium'||p.size==='large'){const h=b.spaces.find(s=>s.id==='provision-hall');assert.ok(h,'medium logistics hall');const q=h.bounds,roof=new Set(b.modules.find(m=>m.role==='provision-roof').cells.map(c=>c.slice(0,3).join(',')));for(let x=q.x;x<q.x+q.width;x++)for(let z=q.z;z<q.z+q.depth;z++)assert.ok(roof.has(K(x,q.y+3,z)),'hall cover');assert.ok(b.modules.find(m=>m.role==='provision-wall').cells.length>0);assert.ok(b.navigation.edges.some(e=>e.from==='provision-junction'&&e.to==='provision-entry'));assert.ok(b.navigation.edges.some(e=>e.from==='provision-entry'&&e.to==='provision-end'));}else assert.ok(!b.spaces.some(s=>s.id==='provision-hall'));
 const a=b.spaces.find(s=>s.id==='secondary-covered-hall'),pr=b.spaces.find(s=>s.id==='provision-hall');assert.ok(a&&pr);assert.ok(a.bounds.x>=pr.bounds.x+pr.bounds.width+2,'separate functional rooms');
 const ar=new Set(b.modules.find(m=>m.role==='annex-roof').cells.map(c=>c.slice(0,3).join(',')));for(let x=a.bounds.x;x<a.bounds.x+a.bounds.width;x++)for(let z=a.bounds.z;z<a.bounds.z+a.bounds.depth;z++)assert.ok(ar.has(K(x,a.bounds.y+3,z)),'annex cover');
 assert.ok(b.modules.find(m=>m.role==='annex-wall').cells.length>0);assert.ok(b.navigation.edges.some(e=>e.from==='annex-junction'&&e.to==='annex-entry'));assert.ok(b.navigation.edges.some(e=>e.from==='annex-entry'&&e.to==='annex-end'));
 const cmd=b.spaces.find(s=>s.id==='command-hall');
 if(p.secondRun!==undefined){assert.ok(cmd);assert.ok(cmd.bounds.x>=a.bounds.x+a.bounds.width+2,'separate command facility');const cr=new Set(b.modules.find(m=>m.role==='command-roof').cells.map(c=>c.slice(0,3).join(',')));for(let x=cmd.bounds.x;x<cmd.bounds.x+cmd.bounds.width;x++)for(let z=cmd.bounds.z;z<cmd.bounds.z+cmd.bounds.depth;z++)assert.ok(cr.has(K(x,cmd.bounds.y+3,z)),'command cover');assert.ok(b.modules.find(m=>m.role==='command-wall').cells.length>0);assert.ok(b.navigation.edges.some(e=>e.from==='alternate-north-junction'&&e.to==='command-junction'));}else assert.ok(!cmd&&!b.modules.some(m=>m.role.startsWith('command-')));
 const firstShelter=shelters[0].bounds,firstRoof=new Set(b.modules.find(m=>m.role==='shelter-roof').cells.map(c=>c.slice(0,3).join(',')));assert.equal(b.modules.find(m=>m.role==='shelter-pillar').cells.length,12);for(let x=firstShelter.x;x<firstShelter.x+firstShelter.width;x++)for(let z=firstShelter.z;z<firstShelter.z+firstShelter.depth;z++)assert.ok(firstRoof.has(K(x,firstShelter.y+3,z)),'first shelter cover');
 const traced=new Set();for(let j=1;j<p.path.length;j++){let [x,z]=p.path[j-1];const [ex,ez]=p.path[j],dx=Math.sign(ex-x),dz=Math.sign(ez-z);while(x!==ex||z!==ez){const k=[x,z].join(',');assert.ok(!traced.has(k),'perimeter self-intersection '+k);traced.add(k);x+=dx;z+=dz;}}
 const uniquePath=new Set(p.path.slice(0,-1).map(q=>q.join(',')));assert.equal(uniquePath.size,p.path.length-1);for(let j=1;j<p.path.length;j++){const [x,z]=p.path[j], [px,pz]=p.path[j-1];assert.ok((x===px)!==(z===pz),'nonzero orthogonal segment');}
 function flood(close){const seen=new Set(['-1,-1']),q=[[-1,-1]];for(let i=0;i<q.length;i++)for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const x=q[i][0]+dx,z=q[i][1]+dz,k=[x,z].join(',');if(x< -1||z< -1||x>p.w||z>p.d||seen.has(k)||occ.has(K(x,2,z))||(close&&z===2&&x>=p.gate&&x<p.gate+3))continue;seen.add(k);q.push([x,z]);}return seen;}
 const interior=p.inside.join(',');assert.ok(!occ.has(K(p.inside[0],2,p.inside[1])));assert.ok(!flood(true).has(interior),'closed gate leaks perimeter');assert.ok(flood(false).has(interior),'open gateway cannot reach courtyard');
 const first=cells[0].slice(0,3),q=[first],seen=new Set([first.join(',')]);for(let i=0;i<q.length;i++)for(const d of [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]){const v=q[i].map((x,k)=>x+d[k]),k=v.join(',');if(occ.has(k)&&!seen.has(k)){seen.add(k);q.push(v);}}assert.equal(seen.size,occ.size);
 const pack=resolvePack4BuilderBlueprint(b,{fixedSupportCells:cells.map(c=>c.slice(0,3)),requireSupport:true});assert.equal(pack.resolvedCount,1);assert.ok(pack.allMountsSupported);
});
