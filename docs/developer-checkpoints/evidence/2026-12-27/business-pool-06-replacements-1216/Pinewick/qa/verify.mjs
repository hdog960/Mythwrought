// Node 22+. node verify.mjs [#622 tree] [Root619 directory] [#619 tree] > validation.json
// Local, read-only comparison. No placement, owner reassessment or workday.
import {readFileSync as read} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const [now='/workspace/Workshop622/work',proof='/workspace/Yard619/Root619',old='/workspace/Yard619/work']=process.argv.slice(2);
const before='94ea4437fb8ff202e60f0495f6efb69d4cc4e70d',after='6259df93b0fae120c61ab4628d92058ee482ad17';
const git=(cwd,...args)=>execFileSync('git',args,{cwd,env:{...process.env,GIT_NO_LAZY_FETCH:'1'},maxBuffer:64*1024*1024});
const hash=data=>createHash('sha256').update(data).digest('hex');
const load=p=>import(pathToFileURL(resolve(now,p)));
const pin=p=>{const b=git(now,'show',after+':'+p);assert.deepEqual(b,read(resolve(now,p)),p);return b};
assert.equal(git(now,'rev-parse','HEAD').toString().trim(),after);
const alpha='assets/civilization/alpha-1515-scope.mjs';
const approvals='assets/civilization/ordinary-desert-production/production-approvals.json.gz';
const sources='src/civilization/original-material-workshops.mjs',settle='src/age-of-discovery/commerce-settlement.mjs';
const terms='src/civilization/redwash-stock-commerce.mjs',quote='src/age-of-discovery/commerce-quote.mjs';
const unchangedSha256={};
for(const p of [alpha,sources,settle,terms,quote,'src/civilization/ordinary-material-workshop.mjs','src/age-of-artifice/cp/craft.mjs','src/civilization/stock-settlement-commerce.mjs','src/civilization/desert-village-workplaces.mjs','src/civilization/original-module-placement-contract.mjs']){
  unchangedSha256[p]=hash(pin(p));assert.equal(unchangedSha256[p],hash(git(old,'show',before+':'+p)),p);
}
const prior=git(old,'show',before+':'+approvals),latest=pin(approvals);
const ledger=b=>{const a=JSON.parse(gunzipSync(b)).admissions,m=new Map(a.map(x=>[x.canonicalId,x]));assert.equal(a.length,m.size);return m};
const A=ledger(prior),B=ledger(latest);
assert.equal(A.size,619);assert.equal(B.size,622);
for(const [id,row] of A)assert.deepEqual(B.get(id),row,id);
const additions=[...B.keys()].filter(id=>!A.has(id)).sort();
assert.deepEqual(additions,['r2:market-square:mountain:small:01','r2:potion-shop:enchanted-forest:small:01','r3:barracks:temperate:small:2']);
const {alphaBuildingScope:scope}=await load(alpha);
const {materialWorkshops,materialWorkshopForPlot}=await load(sources);
const {deliveryStockForPolicy,lastDeliveryCycle,merchantRestockQuantity}=await load(settle);
const {redwashTerms}=await load(terms),{priceQuote}=await load(quote);
const records=[];
for(const [key,reservationSha256] of Object.entries({carp01:'4e0e351fe6f673e7df924c7cdcfafa2d60022332ecafda45944a13e600d7bf81',mine02:'f3169509094198c357c4ab23a58139f52ae2fd056fb3bb05a480d727ea4f674b'})){
  const raw=name=>read(resolve(proof,key,name+'.json'));
  const verify=(name,pin)=>{const b=raw(name);assert.equal(hash(b),pin,name);return JSON.parse(b)};
  const ref=verify('reservation',reservationSha256);
  const {id,version,contractSha256,stockRoleSha256}=ref;
  assert.equal(ref.canonical,before);assert.equal(ref.approvalsSha256,hash(prior));assert.equal(ref.alphaSha256,unchangedSha256[alpha]);
  assert.equal(ref.builderHead,'adcdef7351e4c18a0129c50624cad4f7889e828b');
  assert.deepEqual(scope.originals.filter(r=>r[0]===id).map(r=>r.slice(0,3)),[[id,version,'alpha']]);
  assert(!B.has(id));assert(!A.has(id));
  const source=verify('original-source',version),contract=verify('contract',contractSha256),role=verify('role',stockRoleSha256);
  assert.equal(source.id,id);assert.equal(contract.canonicalId,id);assert.equal(contract.sourceVersion,version);
  assert.equal(role.placementContractSha256,contractSha256);
  assert.deepEqual(contract.entrances,[{at:role.gate,facing:'south',road:true}]);
  assert.equal(materialWorkshops.filter(r=>r.canonicalId===id).length,1);
  const stock=materialWorkshopForPlot({canonicalId:id,sourceVersion:version,turns:0});
  assert.equal(hash(JSON.stringify(stock)),stockRoleSha256);
  const policy=stock.stockPolicyRevision,p=deliveryStockForPolicy(policy),c=p.crafting;
  assert.equal(p.canonicalId,id);assert(!p.dailyTopUp&&!p.recurringLot);
  const offer={...redwashTerms,stockPolicyRevision:policy,merchantId:id,itemId:p.itemId,stockCapacity:p.capacity,stock:0};
  const price=side=>{const q={...offer,stock:1,side,revision:0,quantity:1};const result=priceQuote(q,x=>x===q);assert.ok(result.ok);return result.totalUnits};
  const ware={policy,itemId:p.itemId,recipe:c.id,consumed:c.ingredients,produced:c.outputs,foundingLots:p.foundingLots,lastDelivery:lastDeliveryCycle(p),capacity:p.capacity,buy:price('buy'),sell:price('sell')};
  assert.deepEqual(ware,ref.ware);
  assert.equal(merchantRestockQuantity(offer,0,0,1),c.outputs[0].quantity);
  assert.equal(merchantRestockQuantity(offer,0,0,p.foundingLots),p.capacity);
  assert.equal(merchantRestockQuantity(offer,0,p.foundingLots,p.foundingLots+1),0);
  records.push({key,id,version,contractSha256,stockRoleSha256,reservationSha256,building:stock.building,occupation:stock.occupation,routeStops:stock.route.length,ware,admitted:false});
}
console.log(JSON.stringify({before,after,scope:'Historical role replacement comparison only. No site, owner, gameplay or credit determination.',unchangedSha256,production:{priorSha256:hash(prior),currentSha256:hash(latest),preserved:A.size,current:B.size,additions},records},null,2));
