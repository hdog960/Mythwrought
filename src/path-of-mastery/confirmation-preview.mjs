// A panel has one current destructive confirmation, never a late or conflicting preview.
export function createConfirmationPreview(){
 let current=null,value=null;
 return Object.freeze({
  begin(kind){if(!['respec','all-respec','preset'].includes(kind))throw Error('Invalid confirmation kind');current=Object.freeze({kind});value=null;return current;},
  current(ticket){return current!==null&&current===ticket;},
  accept(ticket,preview){if(current===null||ticket!==current||!preview?.ok)return false;value=preview;return true;},
  take(kind){if(current?.kind!==kind||value===null)return null;const p=value;current=null;value=null;return p;},
  cancel(){current=null;value=null;}
 });
}
