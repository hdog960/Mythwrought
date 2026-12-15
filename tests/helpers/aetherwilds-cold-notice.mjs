export function watchGatewayColdNotice(expected) {
  window.aetherwildsColdNotice=null;
  // The status area can announce more than one event before the next browser
  // poll, or even within the same observer delivery. Keep the actual write.
  const observer=new MutationObserver(records=>{
    if(!records.some(({target,addedNodes})=>target.id==='status'&&
      [...addedNodes].some(node=>node.textContent===expected)))return;
    window.aetherwildsColdNotice=expected;
    observer.disconnect();
  });
  observer.observe(document,{subtree:true,childList:true});
}
