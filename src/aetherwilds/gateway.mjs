// AW22 independent ancient gateway geometry. No main-world injection or award authority.
const gwHash=(s,x,z,k)=>{let n=((s|0)^Math.imul(Math.floor(s/4294967296)|0,0x632be59b)^Math.imul(x,0x9e3779b1)^Math.imul(z,0x85ebca77)^k)|0;n=Math.imul(n^(n>>>16),0x7feb352d);n=Math.imul(n^(n>>>15),0x846ca68b);return(n^(n>>>16))>>>0;};
export function gatewayBlueprint(){
 const cells=new Map(),set=(x,y,z,material)=>cells.set([x,y,z].join(','),Object.freeze({x,y,z,material}));
 for(let z=-7;z<=7;z++)for(let x=-6;x<=6;x++)set(x,0,z,'ancient-rune-masonry');
 for(const z of [-3,3]){
  for(let y=1;y<=5;y++)for(const x of [-5,-4,4,5])set(x,y,z,'aetherstone');
  for(let x=-5;x<=5;x++){const y=8-Math.floor(Math.abs(x)/2);set(x,y,z,'veil-metal');set(x,y+1,z,'ancient-rune-masonry');}
 }
 for(const x of [-6,6])for(let z=-5;z<=5;z++)for(let y=1;y<=3;y++)set(x,y,z,'ancient-rune-masonry');
 for(const x of [-4,4])for(let z=-1;z<=1;z++)set(x,1,z,'luminal-stone');
 set(0,1,0,'aetherstone');set(0,2,0,'veil-metal');
 return Object.freeze({cells:Object.freeze([...cells.values()]),pedestal:Object.freeze({x:0,y:3,z:0}),entrances:Object.freeze([{x:0,y:1,z:-8},{x:0,y:1,z:8}].map(Object.freeze))});
}
export function planGatewaySite({seed,site,observe}={}){
 if(!Number.isSafeInteger(seed)||!site||![site.x,site.y,site.z].every(Number.isSafeInteger)||Math.abs(site.x)>2**30-32||Math.abs(site.z)>2**30-32||site.y<-209||site.y>240||typeof observe!=='function')return {ok:false,reason:'invalid-site'};
 const id='aw:gateway:v2:'+seed+':'+site.x+':'+site.y+':'+site.z;
 const roll=gwHash(seed,site.x,site.z,0x992a1^site.y);
 if(roll%32!==0)return {ok:false,reason:'rarity'};
 const shape=gatewayBlueprint(),origin=Object.freeze({x:site.x,y:site.y,z:site.z}),o=observe(origin,shape,id);
 if(!o||o.newGeneration!==true||o.ownerApproved!==true||o.caveReachable!==true||o.unedited!==true||o.reservationClear!==true||o.supported!==true||o.clearVolume!==true)return {ok:false,reason:'owner-eligibility'};
 const relic=gwHash(seed,site.x,site.z,0x827ced^site.y)%10<3;
 return Object.freeze({ok:true,id,origin,shape,artifactEligible:relic,artifactProposal:relic?'aetherheart':null});
}

export function planBoundGateway({seed,site,revision,observe}={}){
 if(!Number.isSafeInteger(revision)||revision<0||typeof observe!=='function')return {ok:false,reason:'invalid-revision'};
 return planGatewaySite({seed,site,observe:(origin,shape,id)=>{
 const o=observe(origin,shape,id);
 return o&&o.siteId===id&&o.revision===revision&&typeof o.caveSourceId==='string'&&o.caveSourceId.length>0&&o.caveSourceId.length<=160?o:null;
 }});
}
export const ROD_RECIPE_PROPOSAL=Object.freeze({output:'aetherwilds-lightning-rod',inputs:Object.freeze([['aetherheart',1],['veil-metal',3],['luminal-stone',2]].map(([item,quantity])=>Object.freeze({item,quantity}))),status:'candidate-only-owner-item-recipe-unapproved'});
export function planRelicEligibility({gateway,observation}={}){
 if(!gateway?.ok||!gateway.artifactEligible||!observation||observation.siteId!==gateway.id||observation.loaded!==true||observation.pedestalReachable!==true||observation.claimed!==false||!Number.isSafeInteger(observation.revision)||observation.revision<0)return {ok:false,reason:'not-eligible'};
 return Object.freeze({ok:true,command:Object.freeze({type:'request-canonical-relic-settlement',siteId:gateway.id,expectedRevision:observation.revision,itemProposal:'aetherheart'})});
}
