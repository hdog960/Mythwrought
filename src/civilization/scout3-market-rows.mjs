import {readOriginalMarketFixtures} from './original-trade-shop-fixtures.mjs'
export function originalMarketRows(b){
 const selected=readOriginalMarketFixtures(b,v=>v.physicalVariant===undefined)
 if(!selected||b.nativeMaterialOverrides?.length)throw Error('Unsupported market source binding')
 const fixtures=new Map(selected.map(x=>[String(x.at),x]))
 return b.voxels.map(({x,y,z,kind:role,material:asset,orientation,physicalVariant})=>{
  const at=[x,y,z],choice=fixtures.get(String(at)),angle=choice?.orientation??orientation,variant=choice?.variant??physicalVariant
  if(choice&&choice.asset!==asset||asset.startsWith('pack5:')&&!variant)throw Error('Missing exact market stock owner')
  return {at,asset,role,...(angle!==undefined&&{orientation:angle}),...(variant!==undefined&&{variant})}
 })
}
