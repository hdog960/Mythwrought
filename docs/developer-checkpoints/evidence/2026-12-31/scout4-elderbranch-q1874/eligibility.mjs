import fs from 'node:fs'
import {readFile} from 'node:fs/promises'
import {isSettlementSizeEligible} from './src/civilization/settlement-catalog-offer.mjs'
import {openOrdinaryDesertProduction} from './src/civilization/ordinary-desert-production.mjs'
const production=await openOrdinaryDesertProduction({assets:new URL('http://localhost/assets/civilization/'),fetcher:async url=>new Response(await readFile(new URL('./stock-stage'+new URL(url).pathname,import.meta.url)))})
export function decide({biome,size}){
 const classes=['village','town','city'].map(classification=>({classification,sizeEligible:isSettlementSizeEligible(classification,size),acceptsSite:production.acceptsSite({biome,classification})}))
 return {biome,size,classes,controlOnly:classes.find(c=>c.sizeEligible&&c.acceptsSite)?.classification??null}
}
if(process.argv[1].endsWith('eligibility.mjs')){
const all={}
for(const f of fs.readdirSync('s4/meta')){
 const {id,e}=JSON.parse(fs.readFileSync('s4/meta/'+f));all[id]=decide(e)
}
fs.writeFileSync('s4/classes.json',JSON.stringify(all))
}
