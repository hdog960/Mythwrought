// Browser-only harness. Inject actual UNI and Adventure ESM exports on an isolated fresh origin.
// NOT EXECUTED in Session9: browser navigation blocked by administrator before tests.
export async function testPendingPersistence({openGameplayTransactions,gameplayTransition,planPendingReservation,planPendingClear,reviewPendingTrade,indexedDB}){
 let n=0;const check=(ok,msg)=>{if(!ok)throw Error(msg);n++};
 const scope={worldId:'ad9-fixture',profileId:'p',generation:'g'},actorId='a';
 const q=(source,attemptId,expectedRevision,evidence='controlled')=>({actorId,source,sourceRevision:'r1',attemptId,expectedRevision,evidence});
 const trade=q('fixture:trade','trade1',1,'exact quote'),pending={scope,quoteId:'fixture:q',pendingRevision:'p1',request:trade};
 let raw=null,active=true;
 const ports={verifySnapshot:s=>s.raw===raw,verifyPending:p=>JSON.stringify(p)===JSON.stringify(pending),verifyOutcome:e=>e.outcome==='settled',verifyFinalDenial:()=>false,verifyClear:()=>true,clearClaim:()=> 'fixture:clear'};
 const host={indexedDB,scope,readContext:()=>({...scope,actorId,mode:'survival',active,writable:true}),canInitialize:()=>true,initialState:JSON.stringify({adventure:{pendingTrade:null},wallet:100}),validateState:s=>{try{return Number.isInteger(JSON.parse(s).wallet)&&!!JSON.parse(s).adventure}catch{return false}},verifyReservation:()=>true,reservationClaim:()=> 'fixture:reserve',plan:(req,s)=>{const st=JSON.parse(s);if(req.source==='fixture:reserve')return planPendingReservation(req,s,pending,host);if(req.source==='fixture:clear')return planPendingClear({raw,host,transition:gameplayTransition,request:req,rawState:s,ports});if(req.source==='fixture:trade'&&JSON.stringify(st.adventure.pendingTrade?.request)===JSON.stringify(req))return {claim:'fixture:trade',state:JSON.stringify({...st,wallet:90}),outcome:'settled'};return null;}};
 let db=await openGameplayTransactions(host);
 check((await db.initialize()).ok,'initialize strict transaction');
 check((await db.commit(q('fixture:reserve','r1',0))).ok,'reserve');
 db.close();db=await openGameplayTransactions(host);
 let snap=await db.snapshot();raw=snap.raw;
 check(JSON.stringify(JSON.parse(JSON.parse(raw).state).adventure.pendingTrade)===JSON.stringify(pending),'pending survives reopen');
 check(!(await db.commit(q('fixture:clear','early',1))).ok,'uncommitted clear rejected');
 const second=await openGameplayTransactions(host);
 const commits=await Promise.all([db.commit(trade),second.commit(trade)]);
 check(commits.every(x=>x.ok)&&commits.filter(x=>x.replayed).length===1,'concurrent exact replay');
 db.close();second.close();db=await openGameplayTransactions(host);
 snap=await db.snapshot();raw=snap.raw;
 check(JSON.parse(JSON.parse(raw).state).wallet===90,'one debit persisted');
 check((await db.recover(trade)).replayed,'recover persisted exact receipt');
 check(!(await db.recover({...trade,evidence:'changed'})).ok,'altered request rejected');
 check(reviewPendingTrade({raw,host,transition:gameplayTransition,pending,...ports}).status==='committed','exact recovery after reopen');
 active=false;check(!(await db.commit(q('fixture:clear','clear',2))).ok,'inactive clear denied');active=true;
 check((await db.commit(q('fixture:clear','clear',2))).ok,'clear committed');db.close();db=await openGameplayTransactions(host);
 snap=await db.snapshot();raw=snap.raw;const state=JSON.parse(JSON.parse(raw).state);
 check(state.adventure.pendingTrade===null&&state.wallet===90,'clear persists');
 check((await db.recover(trade)).replayed,'original replay after clear');
 check(JSON.parse(raw).receipts.length===3,'all receipts retained');
 const backup=JSON.stringify({snapshot:raw});const restored=JSON.parse(backup).snapshot;
 check(restored===raw&&gameplayTransition(restored,{kind:'snapshot'},host).result.ok,'backup roundtrip read validation only');
 check(!gameplayTransition(restored.replace('fixture:trade','bad source'),{kind:'snapshot'},host).result.ok,'corrupt backup rejected');
 db.close();return n;
}
