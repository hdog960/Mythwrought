import {pathToFileURL} from 'node:url';
import {runSupervisedInitialPrestige} from './prestige-lot-supervisor.mjs';

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const dispatchStart=performance.now(),args=process.argv.slice(2);
  let depositInput;
  if(args.at(-4)==='--admission-ticket'){
    const [,ticketFile,ticketSha256,slotArg]=args.splice(-4);
    const start=args[0]?.startsWith('--deadline-ms=')?1:0;
    if(args[start]==='--discover'||!['0','1'].includes(slotArg))throw Error('Admission Ticket requires a bound descriptor request and slot 0 or 1');
    const {checkPassiveTicketDispatch}=await import('./compile-passive-admission-ticket.mjs');
    try{
      const bound=await checkPassiveTicketDispatch({ticketFile,ticketSha256,slot:Number(slotArg),
        requestFile:args[start],requestSha256:args[start+1]});
      depositInput={...bound,ticketFile,requestFile:args[start],destination:args[start+2]};
      if(args.at(-1)==='--source-preflight')throw Error('Ticket requires actual native planning');
      process.stderr.write(JSON.stringify({prestigeAdmissionTicket:bound})+'\n');
    }catch{
      console.log(JSON.stringify({ok:false,state:'admission-ticket-mismatch'}));process.exitCode=1;
    }
  }
  if(!process.exitCode){
    const result=await runSupervisedInitialPrestige(args,{dispatchStart,onPhase:stage=>process.stderr.write(JSON.stringify({prestigeLotPhase:stage})+'\n')});
    if(result.code===0&&depositInput){
      const {depositCompletedPassiveNative}=await import('./passive-admission-deposit.mjs');
      await depositCompletedPassiveNative(depositInput);
    }
    if(result.stderr)process.stderr.write(result.stderr);
    if(result.stdout)process.stdout.write(result.stdout);
    else console.log(JSON.stringify({ok:false,state:result.state,timing:result.timing,...(result.discoveryRefusal&&{discoveryRefusal:result.discoveryRefusal}),...(result.sourceRefusal&&{sourceRefusal:result.sourceRefusal})}));
    process.exitCode=result.code;
  }
}
