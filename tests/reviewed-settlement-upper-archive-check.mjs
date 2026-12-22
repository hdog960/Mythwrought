import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {inspectReviewedSettlementUpperArchive,openReviewedSettlementUpperAllowance} from '../src/civilization/reviewed-settlement-upper-allowance.mjs';
const [pairPath,sourcePath]=process.argv.slice(2);
const pair=read(pairPath),rawSource=read(sourcePath); const source=rawSource[0]===31&&rawSource[1]===139?gunzipSync(rawSource):rawSource;
const out=await inspectReviewedSettlementUpperArchive(pair,source);
assert(out);
assert.equal(out.road.length,3);assert.equal(out.sectionKey,'sky:-73,111,0');
for(const [one,two] of [[Buffer.concat([pair,Buffer.from(' ')]),source],[pair,Buffer.concat([source,Buffer.from(' ')])],[source,pair]])assert.equal(await inspectReviewedSettlementUpperArchive(one,two),null);
for(const [scope,valid] of [[JSON.parse(pair).scope,false],[{...JSON.parse(pair).scope,seed:1},true]]){
 const world={seed:2131249359,base:{generationProfile:{generator:'mythwrought-world-ascension-v120'}}};
 assert.equal(await openReviewedSettlementUpperAllowance({pairBytes:pair,sourceBytes:source,world,location:{scope},isCurrent:()=>valid}),null);
}
console.log(JSON.stringify({stockDecoded:true,ownedRows:out.owned,road:out.road,section:out.sectionKey,negativeControls:5,liveAuthority:false}));
