import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { openPinnedBuilderSources, readPinnedBlueprint } from './pinned-builder-sources.mjs';
import { consecutiveVillageRoadStages, openVillagePlacementStage, villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';
import { tradePlacementTransform } from '../../src/civilization/trade-materializer.mjs';

const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const pin=async (path,sha256)=>{assert.match(sha256,/^[a-f0-9]{64}$/);const bytes=await readFile(path);assert.equal(digest(bytes),sha256,'Artifact bytes differ');return JSON.parse(bytes);};
const point=p=>{assert(Array.isArray(p)&&p.length===3&&p.every(Number.isFinite),'Malformed point');return p.map(Math.floor);};
const key=p=>p.join(','),column=p=>[p[0],p[2]].join(',');
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const scope=s=>({site:s.site,seed:s.seed,generator:s.generator});
const identity=p=>({canonicalId:p.canonicalId,sourceVersion:p.sourceVersion,origin:p.origin,turns:p.turns});
const intersection=(a,b,k=key)=>{const set=new Set(b.map(k));return [...new Set(a.map(k).filter(p=>set.has(p)))].sort();};

function terrainEdits(before,after){
  const rows=raw=>{const o=JSON.parse(raw);assert(Array.isArray(o.edits),'Unsupported base owner');const m=new Map();for(const r of o.edits){assert(r.length>=4&&r.slice(0,3).every(Number.isSafeInteger));const k=key(r.slice(0,3));assert(!m.has(k),'Duplicate base owner coordinate');m.set(k,r);}return m;};
  const a=rows(before),b=rows(after);return [...new Set([...a.keys(),...b.keys()])].filter(k=>!same(a.get(k),b.get(k))).map(k=>k.split(',').map(Number));
}

function authored(blueprint,plot){
  // The common stock cell transform rotates cell centers; equivalent to the
  // trade transform for integer local cells, including hearth and module plans.
  let cells,extents;
  if(Array.isArray(blueprint.voxels)){cells=blueprint.voxels.map(v=>[v.x,v.y,v.z]);extents=blueprint.extents;}
  else if(Array.isArray(blueprint.placements)){cells=blueprint.placements.map(v=>v.at);const {width,height,depth}=blueprint.footprint;extents={x:width,y:height,z:depth};}
  else if(Array.isArray(blueprint.modules)){cells=blueprint.modules.flatMap(m=>m.cells.map(r=>r.slice(0,3)));const {width,height,depth}=blueprint.envelope;extents={x:width,y:height,z:depth};}
  else throw Error('Unsupported pinned blueprint geometry');
  assert(extents&&[extents.x,extents.z].every(Number.isSafeInteger)&&cells.length,'Missing authored envelope');
  assert(cells.every(p=>p.length===3&&p.every(Number.isSafeInteger)&&p[0]>=0&&p[0]<extents.x&&p[2]>=0&&p[2]<extents.z),'Invalid authored cells');
  const at=tradePlacementTransform({extents},plot);return cells.map(p=>at(p));
}

// A report is optional for early native rejection. Its absence cannot produce
// a disjoint verdict. Paths are explicit and SHA-bound, never discovered.
export async function openCandidateSite({pairPath,pairSha256,canonicalId,reportPath,reportSha256,detachedSourcePath},frozen){
  const pair=await pin(pairPath,pairSha256),s=villagePlacementStageScope(pair.placement);
  assert(consecutiveVillageRoadStages(pair.placement,pair.paving,s),'Not consecutive stock placement/paving');
  const first=openVillagePlacementStage(pair.placement,s).stage,last=openVillagePlacementStage(pair.paving,s).stage;
  assert(first&&last&&same(scope(first),scope(last)));
  assert(last.plots.length===1,'Multi-owner stages require separate retained-owner audit');
  const plot=last.plots[0];assert.equal(plot.canonicalId,canonicalId);
  const source=frozen.sources.get(canonicalId);assert(source);
  const blueprint=source.version===plot.sourceVersion?(await readPinnedBlueprint(frozen.inherited,source)).blueprint:await pin(detachedSourcePath,plot.sourceVersion);assert.equal(blueprint.id,canonicalId);
  const voxels=authored(blueprint,plot),road=last.road.map(r=>point(r.at)),edits=terrainEdits(first.before.base[0],last.staged.base[0]);
  let route=[],routeEvidence='missing';
  if(reportPath){
    const report=await pin(reportPath,reportSha256);
    assert(report.ok===true&&same(scope(report.scope),scope(last))&&same(identity(report.plot),identity(plot)),'Foreign or incomplete installed report');
    assert(report.pairPin===pairSha256||
      report.placementSha256===digest(pair.placement)&&report.pavingSha256===digest(pair.paving),'Installed report not bound to this pair');
    const observed=w=>w.completed.map(s=>{const r=s.reached;assert(r?.seed===last.seed&&r.onGround===true&&r.creative===false,'Unverified grounded route checkpoint');return point([r.x,r.feet,r.z]);});
    if(report.inward?.completed?.length&&report.outward?.completed?.length){
      route=[...(report.route??[]).map(point),...observed(report.inward),...observed(report.outward)];routeEvidence='recorded-route';
    }else if(Array.isArray(report.walks)&&report.walks.length>=2&&report.walks.every(w=>Array.isArray(w.completed)&&w.completed.length)){
      route=report.walks.flatMap(w=>[...w.completed.map(s=>point(s.point)),...observed(w)]);routeEvidence='recorded-walks';
    }else if(report.guardRoom?.actor?.grounded&&report.guardGateway?.actor?.grounded){
      route=[point(report.guardRoom.actor.position),point(report.guardGateway.actor.position)];routeEvidence='observed-guard-endpoints-only';
    }
  }
  return {scope:scope(last),plot:identity(plot),pairSha256,reportSha256:reportSha256??null,voxels,road,edits,route,routeEvidence};
}

export function compareCandidateSites(a,b){
  assert.equal(a.scope.generator,b.scope.generator,'Generator differs: cannot compare');
  if(a.scope.seed!==b.scope.seed)return {status:'different-seeds',checks:{}};
  const checks={},features=['voxels','road','edits','route'];
  for(const x of features)for(const y of features){const xyz=intersection(a[x],b[y]),xz=intersection(a[x],b[y],column);checks[x+'-'+y]={xyz:xyz.length,columns:xz.length,example:xyz.slice(0,6)};}
  // Shared roads or identical terrain columns are not necessarily conflicting.
  // Actual occupied-source or edited-source contact is a clear refusal to
  // reuse independent historic proof; all other contact warrants inspection.
  const blocking=['voxels-voxels','voxels-edits','edits-voxels','voxels-road','road-voxels','voxels-route','route-voxels'];
  const conflict=blocking.some(k=>checks[k].xyz>0);
  const contact=Object.values(checks).some(v=>v.columns>0);
  const complete=[a,b].every(x=>['recorded-route','recorded-walks'].includes(x.routeEvidence));
  return {status:conflict?'exact-contact-refuse-historical-reuse':contact?'column-contact-review':complete?'observed-geometry-disjoint':'observed-geometry-disjoint-route-incomplete',checks,routeEvidence:[a.routeEvidence,b.routeEvidence],scope:[a.scope,b.scope],subjects:[a.plot,b.plot]};
}

export async function auditCandidateSiteCompatibility(builder,a,b){const frozen=await openPinnedBuilderSources(builder);return compareCandidateSites(await openCandidateSite(a,frozen),await openCandidateSite(b,frozen));}
