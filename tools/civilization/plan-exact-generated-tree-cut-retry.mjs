const reasons=new Set(['protected-cut','prestige-cut-depth','hillside-cut-budget']);
export const isGeneratedTreeCutRetryReason=reason=>reasons.has(reason);
/** A cut limit can be reported before the stock receiver checks material ownership.
 * This only re-nominates the exact reported contact for the caller's stock whole
 * generated-tree proof. Real soil, unknown flora, saved owners, and water still
 * fail through exact contact inclusion and unchanged reserved-source checks. */
export function planExactGeneratedTreeCutRetry(fit,contacts,planTrees){
 const at=fit?.at;
 if(fit?.ok!==false||!isGeneratedTreeCutRetryReason(fit.reason)||!Array.isArray(at)||at.length!==3||!at.every(Number.isSafeInteger)||
    !Array.isArray(contacts)||contacts.some(c=>c.join()===at.join())||typeof planTrees!=='function')return {ok:false,reason:'unrelated-generated-tree-cut'};
 const proof=planTrees([...contacts,at]);
 if(!proof?.ok)return proof??{ok:false,reason:'missing-generated-tree-proof'};
 return proof.cells?.some(c=>c.at.join()===at.join())?proof:{ok:false,reason:'cut-cell-not-a-proven-tree'};
}
