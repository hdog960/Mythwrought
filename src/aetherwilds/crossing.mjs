import {DIMENSION,BOUNDS} from './provider.mjs';
// Commands only: durable state, revision and receipts belong to host.
const id=v=>typeof v==='string'&&/^[A-Za-z0-9:_-]{1,100}$/.test(v);
const point=p=>p&&['main',DIMENSION].includes(p.dimension)&&[p.x,p.y,p.z].every(Number.isSafeInteger)&&Math.abs(p.x)<2**30&&Math.abs(p.z)<2**30&&p.y>=BOUNDS.minY&&p.y<=BOUNDS.maxY-2;
const copy=p=>Object.freeze({dimension:p.dimension,x:p.x,y:p.y,z:p.z});
const same=(a,b)=>point(a)&&point(b)&&['dimension','x','y','z'].every(k=>a[k]===b[k]);
const near=(a,b)=>point(a)&&point(b)&&a.dimension===b.dimension&&Math.abs(a.x-b.x)+Math.abs(a.y-b.y)+Math.abs(a.z-b.z)<=4;
const revision=v=>Number.isSafeInteger(v)&&v>=0&&v<Number.MAX_SAFE_INTEGER-1;
const deny=reason=>Object.freeze({ok:false,reason});
const validTarget=(t,rod,pair,r)=>t&&t.loaded===true&&t.rod===true&&t.pairId===pair&&t.revision===r&&t.safe===true&&near(rod,t.landing)&&!same(rod,t.landing);
export function planCrossing({state,request,observe}={}){
 if(!state||!revision(state.revision)||!request||!id(request.id)||request.expectedRevision!==state.revision||!near(state.player,request.rod)||typeof observe!=='function')return deny('invalid-or-stale');
 if(state.pending||state.lastCrossingId===request.id)return deny('busy-or-replay');
 const pair=request.pair;
 if(!pair||!id(pair.id)||!point(pair.a)||!point(pair.b)||pair.a.dimension!=='main'||pair.b.dimension!==DIMENSION)return deny('invalid-pair');
 const from=state.player.dimension==='main'?pair.a:pair.b,to=state.player.dimension==='main'?pair.b:pair.a;
 const seen=observe(copy(from));
 if(!same(from,request.rod)||!seen||seen.loaded!==true||seen.rod!==true||seen.pairId!==pair.id||seen.revision!==state.revision)return deny('source-not-verified');
 const target=observe(copy(to));if(!validTarget(target,to,pair.id,state.revision))return deny('destination-not-ready');
 return Object.freeze({ok:true,intent:Object.freeze({id:request.id,revision:state.revision,pairId:pair.id,source:copy(state.player),sourceRod:copy(from),targetRod:copy(to),destination:copy(target.landing)})});
}
export function planCrossingCommit({state,intent,receipt,observe}={}){
 const p=state?.pending;
 if(!p||!intent||!receipt||!id(intent.id)||!id(intent.pairId)||!revision(intent.revision)||state.revision!==intent.revision+1||!same(state.player,intent.source)||state.lastCrossingId===intent.id||p.id!==intent.id||p.pairId!==intent.pairId||p.revision!==intent.revision||!['source','sourceRod','targetRod','destination'].every(k=>same(p[k],intent[k]))||!near(intent.source,intent.sourceRod)||!near(intent.targetRod,intent.destination)||intent.sourceRod.dimension===intent.targetRod.dimension||receipt.id!==intent.id||receipt.revision!==state.revision||receipt.durable!==true||typeof observe!=='function')return deny('no-durable-matching-intent');
 const t=observe(copy(intent.targetRod));
 if(!validTarget(t,intent.targetRod,intent.pairId,state.revision)||!same(t.landing,intent.destination))return deny('destination-changed');
 return Object.freeze({ok:true,command:Object.freeze({type:'commit-dimensional-location',id:intent.id,expectedRevision:state.revision,destination:copy(intent.destination),pairId:intent.pairId})});
}
// Receivers use the canonical finished row. The pending reservation does not authorize arrival.
export function settledCrossingDestination(receipt, pair) {
  const request = receipt?.request;
  if (!id(pair?.id) || pair.a?.dimension !== 'main' || pair.b?.dimension !== DIMENSION ||
      request?.source !== 'aetherwilds:crossing-settled' || request.sourceRevision !== 'pair:' + pair.id ||
      !revision(request.expectedRevision) || receipt.revision !== request.expectedRevision + 1 ||
      typeof request.evidence !== 'string' || typeof receipt.outcome !== 'string') return null;
  try {
    const intent = JSON.parse(request.evidence), command = JSON.parse(receipt.outcome);
    if (!revision(intent?.revision) || intent.revision + 1 !== request.expectedRevision ||
        intent.id !== 'crossing:' + intent.revision || request.attemptId !== intent.id ||
        receipt.claim !== 'aw:crossed:' + intent.id || intent.pairId !== pair.id) return null;
    const from = intent.source?.dimension === 'main' ? pair.a : pair.b;
    const to = from === pair.a ? pair.b : pair.a;
    if (!same(intent.sourceRod, from) || !same(intent.targetRod, to) ||
        !near(intent.source, from) || !near(intent.destination, to) || same(intent.destination, to) ||
        command?.type !== 'commit-dimensional-location' || command.id !== intent.id ||
        command.expectedRevision !== request.expectedRevision || command.pairId !== pair.id ||
        !same(command.destination, intent.destination)) return null;
    return copy(command.destination);
  } catch {
    return null;
  }
}

export function recoverCrossing(state){
 if(!state||!revision(state.revision)||!point(state.player))return deny('invalid-state');
 if(!state.pending)return {ok:true,action:'retain-authoritative-location'};
 const p=state.pending;
 if(!id(p.id)||!same(state.player,p.source)||!revision(p.revision)||state.revision!==p.revision+1)return deny('manual-recovery-preserve-bytes');
 return {ok:true,action:'abort-uncommitted-intent',expectedRevision:state.revision,id:p.id};
}
