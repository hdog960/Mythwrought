// Isolated Builder 4 S13: same-ID Miraj crown recovery; no runtime registration.
export function restoreMirajCrown(original,effective,validateBlueprint){
 const id='r4:arcane-academy:desert:large:03',key=c=>c.at.join(','),eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),assert=(ok,msg)=>{if(!ok)throw Error(msg)};
 assert(original.id===id&&effective.id===id,'wrong owner identity');
 assert(original.cells.length===34974&&effective.cells.length===34649,'unexpected pinned source size');
 const a=new Map(original.cells.map(c=>[key(c),c])),b=new Map(effective.cells.map(c=>[key(c),c]));
 assert(a.size===34974&&b.size===34649,'duplicate coordinates');
 let windowChanges=0;for(const [k,c] of b){const prior=a.get(k);assert(prior,'effective coordinate absent in original');if(!eq(prior,c)){assert(prior.role==='window','nonwindow mutation');windowChanges++;}}
 assert(windowChanges===74,'unexpected aperture delta');
 const missing=original.cells.filter(c=>!b.has(key(c))).sort((u,v)=>u.at[1]-v.at[1]||u.at[0]-v.at[0]||u.at[2]-v.at[2]);
 assert(missing.length===325&&missing.filter(c=>c.role==='column').length===293&&missing.filter(c=>c.role==='trim').length===32,'unexpected crown delta');
 const occupied=new Set(b.keys());for(const c of missing){const [x,y,z]=c.at;assert(c.feature?.startsWith('authored-miraj-duneglass-'),'unrecognized crown feature');assert(!occupied.has(key(c))&&occupied.has([x,y-1,z].join(',')),'crown overlap or absent direct backing');occupied.add(key(c));}
 const result={...effective,cells:[...effective.cells,...missing],provenance:{...effective.provenance,isolatedBuilder4Session13:true,restoredOriginalCrownCells:325,notFinalArt:true,liveIntegration:false}};
 validateBlueprint(result);assert(result.cells.length===34974&&occupied.size===34974,'restoration count');
 assert(eq(result.openings,effective.openings),'aperture mutation');return result;
}
