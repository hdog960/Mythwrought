import test from 'node:test';
import assert from 'node:assert/strict';
import {divinity} from '../src/age-of-divinity/covenants.mjs';
function qualify(api,assert){
  let n=0;const ck=(cond,msg)=>{assert(cond,msg);n++};const all=api.religions,scope="world:42:player:1",a=all[0].id,b=all[1].id;
  ck(all.length===8,"eight religions");ck(new Set(all.map(x=>x.id)).size===8,"stable unique ids");
  for(const r of all){ck(r.id.startsWith("divinity:covenant:"),"namespace");ck([r.lore,r.tradition,r.symbol,r.sites,r.blessing,r.prayer,r.reward].every(x=>typeof x==="string"&&x.length>5),"full identity");ck(Object.isFrozen(r)&&Object.isFrozen(r.activities),"immutable definitions");}
  let s=api.initial(scope);ck(s.active===null&&s.records.length===0,"unaffiliated");ck(!api.allegiance(s,a).changed,"cannot join unknown");
  const store=new Map();const verify=(key,channel,who)=>store.get(key);
  const receipt=(key,channel,sequence,covenant,extra={})=>{store.set(key,{scope,channel,sequence,covenant,...extra});return key};
  const first=receipt("d1","discovery",1,a,{kind:"shrine"});
  ck(!api.discover(s,first).changed,"missing authority");ck(!api.discover(s,"fake",verify).changed,"forgery");
  ck(!api.discover(s,receipt("bad","discovery",1,a,{kind:"invented"}),verify).changed,"unknown source");
  ck(!api.discover(s,receipt("gap","discovery",2,a,{kind:"shrine"}),verify).changed,"gap denied");
  ck(!api.discover(s,receipt("wrong","discovery",1,a,{kind:"shrine",scope:"other"}),verify).changed,"scope denied");
  s=api.discover(s,first,verify).state;ck(s.records.length===1&&s.active===null,"discovery not allegiance");
  ck(!api.discover(s,first,verify).changed,"replay");
  s=api.discover(s,receipt("d2","discovery",2,a,{kind:"ruin"}),verify).state;ck(s.records.length===1&&s.cursors.discovery===2,"duplicate discovery consumed");
  s=api.discover(s,receipt("d3","discovery",3,b,{kind:"artifact"}),verify).state;
  s=api.allegiance(s,a).state;ck(s.active===a&&s.records[0].joins===1,"join");
  const earn=(seq,covenant,activity,devotion)=>receipt("e"+seq,"activity",seq,covenant,{activity,devotion});
  ck(!api.earn(s,earn(1,a,"fishing",25),verify).changed,"wrong activity");
  ck(!api.earn(s,earn(1,a,"smithing",26),verify).changed,"overcap");
  ck(!api.earn(s,earn(1,a,"smithing",-1),verify).changed,"negative");
  ck(!api.earn(s,earn(2,a,"smithing",25),verify).changed,"out of order");
  for(let i=1;i<=4;i++){s=api.earn(s,earn(i,a,"smithing",25),verify).state;ck(s.records[0].devotion===i*25,"authored curve");}
  ck(api.rank(100).name==="Devotee","rank reached");ck(!api.earn(s,"e4",verify).changed,"activity replay");
  s=api.allegiance(s,b).state;ck(s.active===b&&s.records[0].devotion===100,"switch preserves");
  s=api.earn(s,earn(5,a,"forging",25),verify).state;ck(s.records[0].devotion===100&&s.cursors.activity===5,"inactive consumed");
  s=api.earn(s,earn(6,b,"husbandry",25),verify).state;ck(s.records[1].devotion===25,"new covenant");
  s=api.allegiance(s,null).state;ck(s.active===null,"leave");
  s=api.allegiance(s,a).state;ck(s.records[0].joins===2&&s.records[0].devotion===100,"rejoin");
  for(let i=7;i<=85;i++)s=api.earn(s,earn(i,a,"forging",25),verify).state;
  ck(s.records[0].devotion===2000,"cap");ck(api.rank(2000).name==="Exalted"&&api.rank(2000).next===null,"maximum rank");
  for(let i=0;i<api.thresholds.length;i++){ck(api.rank(api.thresholds[i]).index===i,"rank boundary");if(i>0)ck(api.rank(api.thresholds[i]-1).index===i-1,"lower rank boundary");}
  const round=api.snapshot(JSON.parse(JSON.stringify(s)));ck(JSON.stringify(round)===JSON.stringify(s),"snapshot roundtrip");ck(Object.isFrozen(round.records[0]),"immutable snapshot");
  for(const bad of [{...s,version:2},{...s,active:"unknown"},{...s,records:[...s.records,s.records[0]]},{...s,cursors:{discovery:-1,activity:1}},{...s,records:[{id:a,devotion:2001,joins:1}]},{...s,records:[{id:a,devotion:5,joins:0}]}]){let denied=false;try{api.snapshot(bad)}catch{denied=true}ck(denied,"reject corrupt snapshot");}
  return n;
}
test('Age of Divinity isolated covenant contract',()=>{assert.equal(qualify(divinity,(ok,msg)=>assert.ok(ok,msg)),71);});
