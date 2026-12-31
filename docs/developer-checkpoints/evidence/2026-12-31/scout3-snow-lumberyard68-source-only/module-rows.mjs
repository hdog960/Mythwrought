import {originalModuleStaticPlacements} from './src/civilization/settlement-materializer.mjs'
export function moduleRows(b,v){
 const role=new Map(b.modules.flatMap(m=>m.cells.map(c=>[c.slice(0,3).join(),m.role])))
 return originalModuleStaticPlacements(b,v).map(r=>({...r,role:role.get(r.at.join())}))
}
