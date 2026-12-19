// AD5/AD6 candidate quote policy; no wallet, inventory, stock mutation, merchant access or settlement authority. Verified input callback must be supplied by trusted host; rates provisional.
export function priceQuote(input,verify){
 const fail=reason=>({ok:false,reason});
 if(!input||typeof verify!=="function"||verify(input)!==true)return fail("unverified-access-or-valuation");
 const {side,itemId,merchantId,revision,quantity,stock,baseUnits,regionBps,rarityBps,conditionBps}=input;
 const id=v=>typeof v==="string"&&/^[A-Za-z0-9:._/-]{1,128}$/.test(v);
 const int=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
 if(!["buy","sell"].includes(side)||!id(itemId)||!id(merchantId)||!int(revision,0,Number.MAX_SAFE_INTEGER)||!int(quantity,1,999)||!int(stock,0,999)||!int(baseUnits,1,Number.MAX_SAFE_INTEGER)||!int(regionBps,5000,20000)||!int(rarityBps,10000,30000)||!int(conditionBps,1000,10000))return fail("invalid-quote");
 if(side==="buy"&&stock<quantity)return fail("insufficient-stock");
 if(side==="sell"&&stock+quantity>999)return fail("stock-capacity");
 const numerator=BigInt(baseUnits)*BigInt(regionBps)*BigInt(rarityBps)*BigInt(conditionBps)*BigInt(side==="buy"?12000:8000);
 const denominator=10000000000000000n;
 const unit=side==="buy"?(numerator+denominator-1n)/denominator:numerator/denominator;
 if(unit<1n)return fail("zero-value");
 const total=unit*BigInt(quantity);
 if(total>BigInt(Number.MAX_SAFE_INTEGER))return fail("overflow");
 return {ok:true,side,itemId,merchantId,revision,quantity,unitUnits:Number(unit),totalUnits:Number(total)};
}
