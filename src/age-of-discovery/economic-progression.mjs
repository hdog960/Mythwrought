// AD7 finite trade evaluation and source activity classification, no wallet/XP/reward authority or new currency.
import {priceQuote} from './commerce-quote.mjs';
export function assessTradeRoute(buy,sell,context,verify){
 const fail=reason=>({ok:false,reason});
 try{
 const nat=v=>Number.isSafeInteger(v)&&v>=0;
 if(!buy||!sell||!context||typeof verify!=="function"||verify(buy,sell,context)!==true||buy.side!=="buy"||sell.side!=="sell"||buy.itemId!==sell.itemId||buy.quantity!==sell.quantity||!context.currencyRef||context.sameCurrency!==true||!nat(context.availablePlayerFunds)||!nat(context.destinationMerchantFunds)||!nat(context.destinationStockCapacity)||context.destinationStockCapacity>999||!nat(context.travelCostUnits)||!nat(context.sourceStockRevision)||!nat(context.destinationStockRevision)||buy.revision!==context.sourceStockRevision||sell.revision!==context.destinationStockRevision)return fail("unverified-route");
 const a=priceQuote(buy,q=>q===buy),b=priceQuote(sell,q=>q===sell);
 if(!a.ok||!b.ok)return fail("invalid-quote");
 if(a.totalUnits>context.availablePlayerFunds||context.travelCostUnits>context.availablePlayerFunds-a.totalUnits||b.totalUnits>context.destinationMerchantFunds||sell.stock+sell.quantity>context.destinationStockCapacity)return fail("route-capacity");
 const profit=BigInt(b.totalUnits)-BigInt(a.totalUnits)-BigInt(context.travelCostUnits);
 if(profit>BigInt(Number.MAX_SAFE_INTEGER)||profit<BigInt(Number.MIN_SAFE_INTEGER))return fail("overflow");
 // Legitimate finite regional trade is allowed; same merchant instant round trips must not mint value.
 if(a.merchantId===b.merchantId&&profit>0n)return fail("same-merchant-arbitrage");
 return {ok:true,estimatedProfitUnits:Number(profit),profitable:profit>0n,requiresRequote:true,guaranteedProfit:false};
 }catch{return fail("unavailable");}
}

export function classifyEconomicActivity(receipt,verify){
 const fail=reason=>({ok:false,reason});
 try{
 const token=v=>typeof v==="string"&&/^[A-Za-z0-9:._/-]{1,128}$/.test(v);
 if(!receipt||typeof verify!=="function"||verify(receipt)!==true||receipt.committed!==true||receipt.reviewOnly!==false||!token(receipt.id)||!token(receipt.semanticId)||!receipt.scope||!["worldId","profileId","generation","actorId"].every(k=>token(receipt.scope[k]))||!Number.isSafeInteger(receipt.revision)||receipt.revision<1)return fail("unverified-activity");
 const kinds={fishing:"gathering",foraging:"gathering",excavation:"exploration",hunting:"hunting",crafting:"production",husbandry:"renewable-production",quest:"contracts",trade:"commerce"};
 if(!Object.hasOwn(kinds,receipt.kind))return fail("unknown-activity");
 // Trade itself is not acquisition credit. No award/XP or currency minting here.
 return {ok:true,category:kinds[receipt.kind],semanticId:receipt.semanticId,receiptId:receipt.id,eligibleForAcquisitionReview:receipt.kind!=="trade"};
 }catch{return fail("unavailable");}
}
