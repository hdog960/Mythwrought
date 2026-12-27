import assert from'node:assert/strict';
// The stock witness cache is explicitly cleared at start/stop. The canvas
// counter, not that reset cache, is the actual monotonically increasing frame.
export async function beginBankWitness(page,preceding=0){
 const priorFrame=await page.evaluate(()=>{const game=window.__mythwroughtTest,canvas=document.querySelector('#scene'),frame=Number(canvas?.dataset.renderedFrames);game.startCivVisualWitness();return frame;});
 assert(Number.isSafeInteger(priorFrame)&&priorFrame>=preceding,'Actual rendered canvas frame regressed');
 return priorFrame;
}
