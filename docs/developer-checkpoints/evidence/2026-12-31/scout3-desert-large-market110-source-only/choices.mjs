import {readTradeShopFixtures,readOriginalMarketFixtures} from './src/civilization/original-trade-shop-fixtures.mjs'
import {scoutTradeRows} from './src/civilization/scout4-trade-rows.mjs'
export function choicesFor(b){
 const choices=b.category==="jeweler"?readTradeShopFixtures(b,t=>t.material==="pack5:086"?"ledger-service":"curio-arcade",v=>v.physicalVariant===undefined):readOriginalMarketFixtures(b,v=>v.physicalVariant===undefined)
 if(!choices||b.nativeMaterialOverrides?.length)throw Error('Unsupported market source binding')
 if(b.category==='jeweler'||b.id.endsWith(':02')||b.id.endsWith(':03')||b.id.endsWith(':04')){
  const cells=new Map(b.voxels.map(t=>[[t.x,t.y,t.z].join(),t]))
  for(const {x,y,z,material,kind,orientation} of b.voxels){
   if(orientation!==undefined||!(kind==='window'||material==='pack2:015'))continue
   const isWall=(dx,dz)=>['wall','window'].includes(cells.get([x+dx,y,z+dz].join())?.kind)
   const xx=+isWall(-1,0)+isWall(1,0),zz=+isWall(0,-1)+isWall(0,1)
   if(zz>xx)choices.push({at:[x,y,z],asset:material,orientation:1})
  }
 }
 return choices
}
export function originalMarketRows(b){return scoutTradeRows(b,choicesFor(b))}
