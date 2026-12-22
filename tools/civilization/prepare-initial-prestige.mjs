import {pathToFileURL} from 'node:url';
import {runSupervisedInitialPrestige} from './prestige-lot-supervisor.mjs';

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const result=await runSupervisedInitialPrestige(process.argv.slice(2),{onPhase:stage=>process.stderr.write(JSON.stringify({prestigeLotPhase:stage})+'\n')});
  if(result.stderr)process.stderr.write(result.stderr);
  if(result.stdout)process.stdout.write(result.stdout);
  else console.log(JSON.stringify({ok:false,state:result.state,timing:result.timing}));
  process.exitCode=result.code;
}
