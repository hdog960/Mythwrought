// Isolated Builder 7 same-ID repair; frozen D and Master sources untouched.
export function preserveStargroveCrown(original,master,validate){
 const id="r4:arcane-academy:enchanted-forest:large:03",k=v=>v.join(","),eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 if(original.id!==id||master.id!==id||original.cells.length!==34892||master.cells.length!==34536)throw Error("unexpected frozen cohort");
 const source=new Map(original.cells.map(c=>[k(c.at),c])),repair=new Map(master.cells.map(c=>[k(c.at),c]));
 if(source.size!==original.cells.length||repair.size!==master.cells.length)throw Error("duplicate source coordinate");
 let windows=0;for(const [key,c] of repair){const o=source.get(key);if(!o)throw Error("unexpected added Master cell");if(!eq(o,c)){if(o.role!=="window")throw Error("non-window Master mutation");windows++;}}
 const restored=original.cells.filter(c=>!repair.has(k(c.at)));
 if(restored.length!==356||windows!==68||restored.some(c=>!["column","trim"].includes(c.role)||!["live:stone","live:crystal"].includes(c.asset)))throw Error("unexpected crown delta");
 const cells=original.cells.map(c=>repair.get(k(c.at))??c),by=new Map(cells.map(c=>[k(c.at),c])),nav=new Set(original.navigation.map(n=>k(n.at))),counts={restored:restored.length,shaft:0,crystal:0,backing:0,groundedCoordinatePaths:0,routeClearance:0,apertureClearance:0,windowRecords:0};
 if(!eq(original.navigation,master.navigation)||!eq(original.spaces,master.spaces)||!eq(original.features,master.features))throw Error("Master non-window program changed");
 const direction={north:[0,-1],east:[1,0],south:[0,1],west:[-1,0]};
 for(const c of restored){if(!eq(by.get(k(c.at)),c))throw Error("restored coordinate mismatch");const [x,y,z]=c.at;if(c.role==="column")counts.shaft++;else counts.crystal++;
 const lower=by.get(k([x,y-1,z]));counts.backing++;if(!lower)throw Error("missing direct source backing");
 // Coordinate continuity to the first unchanged roof/base cell; does not establish certified load.
 let h=y;while(h>=0&&by.has(k([x,h,z]))){counts.groundedCoordinatePaths++;if(repair.has(k([x,h,z])))break;h--;}if(h<0||!repair.has(k([x,h,z])))throw Error("no inherited bearing coordinate");
 }
 const restoredSet=new Set(restored.map(c=>k(c.at)));
 for(const n of original.navigation){const [x,y,z]=n.at;for(let dy=0;dy<2;dy++){counts.routeClearance++;if(restoredSet.has(k([x,y+dy,z])))throw Error("crown obstructs route");}}
 for(const o of master.openings){const [x,y,z]=o.at;if(o.kind==="window"){counts.windowRecords++;const c=by.get(k(o.at)),d=direction[o.facing];if(!c||c.role!=="window"||c.facing!==o.facing||!d)throw Error("window mismatch");const [dx,dz]=d;if(!nav.has(k([x-dx,2,z-dz])))throw Error("missing window approach");for(let h=0;h<8;h++){counts.apertureClearance++;if(by.has(k([x+dx,h,z+dz])))throw Error("blocked outward window");}}else if(restoredSet.has(k(o.at)))throw Error("crown obstructs opening");}
 const candidate={...original,cells,openings:master.openings,provenance:{...original.provenance,session14:"builder7-crown-preserving-window-repair",masterCandidateRetained:true,notFinalArt:true}};
 const result=validate(candidate);if(cells.length!==34892||by.size!==source.size)throw Error("volume mismatch");
 return {candidate,evidence:{id,counts,restoredCells:restored,originalCells:source.size,masterCells:repair.size,candidateCells:by.size,windowOnlyChanges:windows,originalWindows:original.openings.filter(o=>o.kind==="window").length,candidateWindows:master.openings.filter(o=>o.kind==="window").length,schema:result,sourceOnly:true,nativeApproved:false,loadApproved:false}};
}
