import {open} from './world.mjs';
import fs from 'node:fs';
import {settlementClassAtRegion as classification,matchesPrimarySettlementBiome as matches,inspectPrimarySettlementSite as inspect} from '../moon/src/civilization/site-discovery.mjs';
const {world,seed}=open('docs/developer-checkpoints/evidence/2026-12-25/mountain-watchtower-job-ready/pair.json');
const known=JSON.parse(fs.readFileSync('/workspace/moon-trials/known.json'));
const st=performance.now();let count=0;
for(let x=-55;x>=-59&&count<15;x--)for(let z=-54;z<=54&&count<15;z++) {
 if(classification(seed,x,z)!=='village'||!matches(seed,x,z,'enchanted-forest')||known['civ:surface-v1:'+seed+':'+x+':'+z])continue;
 const t=performance.now(),{site}=inspect(world,x,z);if(!site||site.waterSamples)continue;
 count++;
 console.log(JSON.stringify({seed,rx:x,rz:z,x:site.center[0],z:site.center[2],min:site.minY,max:site.maxY,opened:st,elapsed:performance.now()-t}));
}
