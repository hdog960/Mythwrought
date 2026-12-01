// Actual candidate producer-box audit. No world placement or native/browser claim.
export function auditBuilder8Service(bp,spec,p2,p3,w,f){
 const cells=new Map(bp.placements.map(p=>[p.at.join(','),p])),solids=[],fixtures=[],issues=[],counts={oak:0,roof:0,roofBoxes:0,live:0,mounts:0,fixtureBoxes:0,visibleBoxes:0,solidChecks:0,interChecks:0,portalChecks:0,staticPairs:0,stateRoundtrips:0};const turn={north:0,east:1,south:2,west:3,none:0};const add=(at,b)=>b.map((n,i)=>n+at[i%3]);const overlap=(a,b)=>[0,1,2].every(i=>Math.min(a[i+3],b[i+3])-Math.max(a[i],b[i])>1e-8);const fail=(kind,at,other)=>issues.push({kind,at,other});
 const oak=p2.pack2Shape(59,0).boxes;if(!p2.pack2PreviewMesh(59,0).triangles)throw Error('empty oak mesh');
 for(const p of bp.placements){let boxes;
 if(p.asset.startsWith('live:')){boxes=[p.occupancy.bounds];counts.live++;}
 else if(p.asset==='pack2:013'){boxes=oak;counts.oak++;}
 else if(p.asset.startsWith('pack3:')){boxes=p3.pack3ShapeForId(86+Number(p.asset.split(':')[1])).boxes;counts.roof++;counts.roofBoxes+=boxes.length;if(cells.get([p.at[0],p.at[1]-1,p.at[2]].join(','))?.asset!=='pack2:013')fail('roof-backing',p.at);}
 else if(p.asset.startsWith('pack4:')){const n=Number(p.asset.split(':')[1]),rot=turn[p.orientation],isWindow=p.role==='window',id=isWindow?129+n:113+n,shape=isWindow?w.windowShape(id,rot):f.furnishingShape(id,rot),offset=isWindow?w.windowMountOffset(id,rot):f.furnishingMountOffset(id,rot),mesh=isWindow?w.windowPreviewMesh(id,rot):f.furnishingPreviewMesh(id,rot);
 if(!mesh.opaque.length&&!mesh.translucent.length)fail('empty-mesh',p.at);
 if(offset){if(!cells.has(p.at.map((x,i)=>x+offset[i]).join(',')))fail('missing-mount',p.at);}else if(![-1,1].every(d=>cells.has([p.at[0],p.at[1]+d,p.at[2]].join(','))))fail('missing-opening-backing',p.at);
 const state=isWindow?w.windowSaveState(id,rot):f.furnishingSaveState(id,rot),restored=isWindow?w.restoreWindowSaveState(state):f.restoreFurnishingSaveState(state);if(restored.id!==id||restored.rotation!==rot)fail('state-roundtrip',p.at);counts.stateRoundtrips++;
 if(!isWindow){let expected=/seat|bench/.test(p.label)&&!p.label.includes('workbench')?'carved-bench':/table|desk|workbench/.test(p.label)?'traveler-table':null;if(expected&&f.furnishingAsset(id).key!==expected)fail('semantic-family',p.at,expected);}
 counts.mounts++;counts.fixtureBoxes+=shape.collision.length;counts.visibleBoxes+=shape.visible.length;fixtures.push({at:p.at,boxes:shape.collision.map(b=>add(p.at,b))});continue;
 }else throw Error('unknown producer '+p.asset);
 for(const b of boxes)solids.push({at:p.at,b:add(p.at,b)});
 }
 for(const x of fixtures)for(const b of x.boxes)for(const s of solids){counts.solidChecks++;if(overlap(b,s.b))fail('fixture-solid',x.at,s.at);}
 for(let i=0;i<fixtures.length;i++)for(let j=i+1;j<fixtures.length;j++)for(const b of fixtures[i].boxes)for(const a of fixtures[j].boxes){counts.interChecks++;if(overlap(a,b))fail('interfixture',fixtures[i].at,fixtures[j].at);}
 for(const p of bp.portals){let [x,y,z]=p.at,axis=p.from==='outside'?'z':spec.walls.find(([axis,n,lo,hi,pass])=>axis==='x'?n===x&&pass.includes(z):n===z&&pass.includes(x))?.[0];if(!axis){fail('unknown-aperture-axis',p.at);continue;}let sweep=axis==='z'?[x+.22,y,z-.78,x+1.78,y+1.78,z+1.78]:[x-.78,y,z+.22,x+1.78,y+1.78,z+1.78];counts.staticPairs++;for(const s of solids){counts.portalChecks++;if(overlap(s.b,sweep))fail('portal-solid',p.at,s.at);}for(const f of fixtures)for(const b of f.boxes){counts.portalChecks++;if(overlap(b,sweep))fail('portal-fixture',p.at,f.at);}}
 return {id:bp.id,counts,issues};
}

