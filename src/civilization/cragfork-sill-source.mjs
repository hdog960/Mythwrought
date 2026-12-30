import {cragforkPin as p,recipeText} from './cragfork-sill-pins.mjs'
const key=a=>a?.join(',')
const orientation=Object.freeze({north:0,east:1,south:2,west:3})
const locals=Object.freeze([...p.windows.map(c=>Object.freeze({asset:c.asset,numericId:159,at:Object.freeze(c.at),orientation:orientation[c.orientation]})),Object.freeze({asset:'pack1:006',numericId:14,at:Object.freeze([19,1,16]),orientation:0,variant:'lower'})])
const origin=a=>Array.isArray(a)&&a.length===3&&a.every(Number.isSafeInteger)
export const cragforkPlan=s=>s?.canonicalId===p.canonicalId&&s.sourceVersion===p.sourceVersion&&s.turns===0
export const cragforkSource=s=>cragforkPlan(s)&&s.recipeSha256===p.recipeSha256&&s.count===p.manualRows&&origin(s.origin)
export const cragforkRecipeSha=p.recipeSha256
export const cragforkManualRows=p.manualRows
export const cragforkCandidate=s=>s?.canonicalId===p.canonicalId&&s.sourceVersion===p.sourceVersion
const rawRows=s=>locals.map(c=>({...c,at:c.at.map((v,i)=>v+s.origin[i])}))
export function cragforkRow(s,row){
 if(!cragforkSource(s)||!row||!origin(row.at))return false
 return rawRows(s).some(r=>r.asset===row.asset&&r.numericId===row.numericId&&key(r.at)===key(row.at)&&r.orientation===row.orientation&&(r.variant??null)===(row.variant??null)&&row.supportAt==null)
}
export const cragforkWindowRow=(s,row)=>row?.numericId===159&&cragforkRow(s,row)
export function assertCragforkRows(s,rows){
 if(!cragforkSource(s)||rows.length!==p.manualRows||rows.some(r=>!cragforkRow(s,r))||new Set(rows.map(r=>key(r.at))).size!==p.manualRows)
  throw Error('Cragfork source-local row mismatch')
}
const digest=async x=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(x)))),v=>v.toString(16).padStart(2,'0')).join('')
export async function bindCragforkBlueprint(blueprint,contract,source){
 if(!cragforkPlan(source)||blueprint?.id!==p.canonicalId||await digest(blueprint)!==p.sourceVersion||
    await digest(contract)!==p.contractSha256||contract.sourceVersion!==p.sourceVersion||blueprint.placements.length!==p.sourceRows)
  throw Error('Cragfork registered blueprint or contract mismatch')
}
export async function resolveCragforkSource(catalog,source){
 if(!cragforkSource(source))throw Error('Cragfork registered source reference mismatch')
 const entry=catalog.get(p.canonicalId)
 if(entry?.canonicalId!==p.canonicalId||entry.sourceVersion!==p.sourceVersion||!entry.placement?.orientations.includes(0)||!entry.settlements?.includes('village'))throw Error('Cragfork registered catalog owner unavailable')
 const b=await catalog.loadBlueprint(p.canonicalId,{settlement:'village',version:p.sourceVersion})
 await bindCragforkBlueprint(b,entry.placement,source)
 const rows=rawRows(source)
 assertCragforkRows(source,rows)
 return {recipeBytes:new TextEncoder().encode(recipeText),rows}
}
export function cragforkWindowBacking(row){const [x,y,z]=row.at;return [[x,y-1,z],[x,y+1,z],...(row.orientation%2?[[x,y,z-1],[x,y,z+1]]:[[x-1,y,z],[x+1,y,z]])]}
const fixed=boxes=>Object.freeze(boxes.map(b=>Object.freeze(b)))
export function mountCragforkWindow(row,world,source){
 if(!cragforkWindowRow(source,row)||row.variant!==null)throw Error('Cragfork window mount mismatch')
 const [x,y,z]=row.at
 const backing=cragforkWindowBacking(row);if(backing.some(a=>world.get(...a)!==4))throw Error('Cragfork original timber backing missing')
 const feet=fixed([[0,0,.49,1,.045,.51],[0,.955,.49,1,1,.51],[0,.045,.49,.045,.955,.51],[.955,.045,.49,1,.955,.51]].map(b=>row.orientation%2?[b[2],b[1],b[0],b[5],b[4],b[3]]:b))
 return Object.freeze({...row,sillFeet:feet,sillProfile:"cragfork-seal375-wood-v1",sillTint:Object.freeze([.40,.24,.17]),supports:fixed([...row.supports,...backing]),
  shape:Object.freeze({...row.shape,visibleBoxes:fixed([...row.shape.visibleBoxes,...feet]),collisionBoxes:fixed([...row.shape.collisionBoxes,...feet])})})
}

export function cragforkProtected(s,a){return cragforkSource(s)&&rawRows(s).some(row=>row.numericId===159&&[row.at,...cragforkWindowBacking(row)].some(v=>key(v)===key(a)))}
