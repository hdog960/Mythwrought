import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,readdirSync} from 'node:fs';
import test from 'node:test';
import {gunzipSync} from 'node:zlib';
import {openPinnedBuilderSources} from '../tools/civilization/pinned-builder-sources.mjs';
import {assembleHousePacket} from '../tools/civilization/prepare-house-prestige-review.mjs';

const sha=bytes=>createHash('sha256').update(bytes).digest('hex'),builder=process.env.BUILDER,skip=builder?false:'BUILDER is not set';
// The two houses that are already published, in the order of their recorded runs.
const houses={desert013:['Ochrehollow','Survey1'],juniperwake:['Pinewick','Birchgrove']};

function recorded(name){
  const folder=new URL('../docs/developer-checkpoints/evidence/2026-12-22/'+name+'-catalog/',import.meta.url),read=file=>readFileSync(new URL(file,folder)),kept=new Map();
  for(const file of readdirSync(new URL('artifacts',folder))){
    const bytes=read('artifacts/'+file);kept.set(sha(bytes),bytes);
    if(bytes[0]===0x1f){const plain=gunzipSync(bytes);kept.set(sha(plain),plain);}
  }
  const prefab=JSON.parse(read('prefab.unsigned.json')),authored=JSON.parse(kept.get(prefab.evidence.structure.artifactSha256));
  const launches=[...kept.values()].filter(bytes=>bytes.length<4000&&bytes.includes('"documentHistory"'));
  const runs=houses[name].map(site=>{
    const {evidence}=JSON.parse(read(site+'.site.unsigned.json')),report=kept.get(evidence.gameplay.artifactSha256),result=JSON.parse(report);
    return {pair:kept.get(evidence.bearing.artifactSha256),report,launch:launches.find(bytes=>JSON.parse(bytes).reportSha256===sha(report)),
      pictures:Object.fromEntries(['front','inside','returnView'].map(key=>[key,kept.get(result[key])]))};
  });
  return {read,kept,input:{runs,approvals:'0'.repeat(64),nativeBytes:kept.get(authored.archivedPhysicalSha256),
    seen:JSON.parse(kept.get(authored.exportedVisuals.sha256)).description}};
}

test('both published houses come back byte for byte from their own runs',{skip},async()=>{
  const frozen=await openPinnedBuilderSources(builder);
  for(const [name,sites] of Object.entries(houses)){
    const {read,kept,input}=recorded(name),{files,documents,receiving,grantsAuthority}=await assembleHousePacket({frozen,...input});
    for(const file of ['entry.unsigned.json','prefab.unsigned.json'])assert(documents[file].equals(read(file)),name+' '+file);
    sites.forEach((site,i)=>assert(documents['site'+(i+1)+'.unsigned.json'].equals(read(site+'.site.unsigned.json')),site));
    assert.deepEqual([...files.keys()].filter(digest=>!kept.has(digest)),[],'every file is one that was published');
    assert.deepEqual([receiving.state,receiving.rooms.length,grantsAuthority],['already-bound',2,false]);
  }
});

test('an unfinished run, another pair, a newer runner file, a changed picture or an unseen picture is refused',{skip},async()=>{
  const frozen=await openPinnedBuilderSources(builder),{input}=recorded('desert013'),[first,second]=input.runs;
  const refuses=(change,reason)=>assert.rejects(assembleHousePacket({frozen,...input,...change}),reason);
  const report=change=>Buffer.from(JSON.stringify({...JSON.parse(first.report),...change}));
  await refuses({runs:[{...first,report:report({ok:false})},second]},/unfinished run/);
  await refuses({runs:[{...first,pair:second.pair},second]},/another pair/);
  await refuses({runs:[{...first,pictures:{...first.pictures,front:first.pictures.inside}},second]},{code:'ERR_ASSERTION'});
  const launch=JSON.parse(first.launch),newer=Buffer.from(JSON.stringify({...launch,launcherModifiedMs:launch.sessions[0].createdMs+1}));
  await refuses({runs:[{...first,launch:newer},second]},/use the checkout that ran it/);
  await refuses({seen:' '},/looked at the pictures/);
  await refuses({runs:[first]},/needs two runs/);
});
