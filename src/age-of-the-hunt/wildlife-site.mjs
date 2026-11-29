// WH4/WH5 candidate read-only placement; no item creation or commit.
export function inspectWildlifeSite({query,readPlacement,readItem,scope,kind,site,attemptId,itemId,now}={}){
 const no=reason=>Object.freeze({ok:false,reason});
 const id=x=>typeof x==="string"&&x.length>0&&x.length<=128&&x.trim()===x;
 const point=p=>Array.isArray(p)&&p.length===3&&p.every(x=>Number.isFinite(x)&&Math.abs(x)<2**26)&&p[1]>=-210&&p[1]<=256;
 const keys=["worldId","profileId","generationId","playerId"];
 if(!scope||!keys.every(k=>id(scope[k]))||!["bait","trap"].includes(kind)||!point(site)||!id(attemptId)||!id(itemId)||!Number.isSafeInteger(now)||now<0||typeof readPlacement!=="function"||typeof readItem!=="function"||!query||!["revision","volume","grounded","residentAt","medium","environment","lineOfSight"].every(k=>typeof query[k]==="function"))return no("invalid-input");
 const p=Object.freeze([...site]);try{
 const revision=query.revision();if(!Number.isSafeInteger(revision)||revision<0)return no("unknown-revision");
 const a=readPlacement(p,now),item=readItem(itemId,now),same=o=>o&&o.version===1&&keys.every(k=>o[k]===scope[k])&&o.tick===now;
 if(!same(a)||a.revision!==revision||a.writable!==true||a.unprotected!==true||a.active!==true||a.creative!==false||a.alive!==true||a.occupancyClear!==true||!point(a.playerFeet)||!point(a.playerEye)||!point(a.site)||!a.site.every((x,i)=>x===p[i]))return no("placement-denied");
 if(!same(item)||item.itemId!==itemId||item.approved!==true||item.available!==true||item.kind!==kind||!id(item.inventoryRevision))return no("item-unapproved");
 if(Math.hypot(...p.map((x,i)=>x-a.playerFeet[i]))>3)return no("out-of-reach");
 const body=Object.freeze(kind==="bait"?{radius:.18,height:.15}:{radius:.45,height:.2});
 if(p[1]+body.height>257||query.residentAt(p)!==true||query.volume(p,body)!=="clear"||query.grounded(p,body)!==true||query.medium([p[0],p[1]+.08,p[2]])!=="air")return no("unsafe-site");
 const e=query.environment(p);if(!e||e.hazard!==false||typeof e.biome!=="string"||!e.biome)return no("unknown-habitat");
 if(query.lineOfSight(a.playerEye,[p[0],p[1]+.1,p[2]])!==true)return no("occluded");
 if(query.revision()!==revision)return no("stale-world");
 const footprint=Object.freeze([p[0]-body.radius,p[1],p[2]-body.radius,p[0]+body.radius,p[1]+body.height,p[2]+body.radius]);
 return Object.freeze({ok:true,proposal:Object.freeze({version:1,...Object.fromEntries(keys.map(k=>[k,scope[k]])),kind,attemptId,itemId,inventoryRevision:item.inventoryRevision,revision,tick:now,site:p,footprint,biome:e.biome,reviewOnly:true,committed:false})});
 }catch{return no("authority-unavailable")}
}
