// GH8 detached mobile action panel. Host owns selection, trusted time and ticks.
// This view never starts an activity, settles a transaction, grants items or XP.
const labels={fishing:'Fishing',foraging:'Foraging',excavation:'Excavation',woodcutting:'Woodcutting',mining:'Mining'};
export function harvestPanelState(snapshot){
 if(!snapshot||!Object.hasOwn(labels,snapshot.kind))return {title:'Gathering',message:'Select an eligible source',action:null,cancel:false};
 const title=labels[snapshot.kind],stage=snapshot.stage;
 if(stage==='submitted')return {title,message:'Awaiting confirmed outcome',action:null,cancel:false};
 if(snapshot.kind==='fishing'&&stage==='cast')return {title,message:'Waiting for a bite',action:null,cancel:true};
 if(snapshot.kind==='fishing'&&stage==='bite')return {title,message:'Bite! Reel in',action:'reel',cancel:true};
 if(snapshot.kind!=='fishing'&&stage==='working')return {title,message:'Gathering in progress',action:null,cancel:true};
 if(snapshot.kind!=='fishing'&&stage==='ready')return {title,message:'Ready to finish',action:'finish',cancel:true};
 return {title,message:'Gathering unavailable',action:null,cancel:false};
}
export function mountHarvestActionPanel(root,{activity,now,enabled}={}){
 if(!root?.ownerDocument||!activity||!['snapshot','reel','finish','cancel'].every(k=>typeof activity[k]==='function')||typeof now!=='function'||typeof enabled!=='function')throw TypeError('Host action ports required');
 const d=root.ownerDocument,section=d.createElement('section'),heading=d.createElement('strong'),status=d.createElement('div'),action=d.createElement('button'),cancel=d.createElement('button');
 section.setAttribute('aria-label','Gathering activity');section.style.cssText='display:grid;gap:6px;max-width:100%;min-width:0;box-sizing:border-box;';
 status.setAttribute('role','status');status.style.overflowWrap='anywhere';
 for(const button of [action,cancel]){button.type='button';button.style.cssText='min-height:44px;min-width:44px;max-width:100%;touch-action:manipulation;white-space:normal;';}
 cancel.textContent='Cancel';section.append(heading,status,action,cancel);root.append(section);
 let disposed=false,busy=false;
 const read=()=>{try{return {snapshot:activity.snapshot(),enabled:enabled()===true};}catch{return {snapshot:null,enabled:false};}};
 function refresh(){if(disposed)return;const s=read(),v=harvestPanelState(s.snapshot);heading.textContent=v.title;if(status.textContent!==v.message)status.textContent=v.message;action.textContent=v.action==='reel'?'Reel in':v.action==='finish'?'Finish':'Continue';action.hidden=!v.action;cancel.hidden=!v.cancel;action.disabled=busy||!s.enabled||!v.action;cancel.disabled=busy||!s.enabled||!v.cancel;}
 function invoke(isCancel){if(disposed||busy)return;const s=read(),v=harvestPanelState(s.snapshot);if(!s.enabled||(isCancel?!v.cancel:!v.action)){refresh();return;}busy=true;refresh();try{if(isCancel)activity.cancel();else activity[v.action](now());}finally{busy=false;refresh();}}
 const onAction=()=>invoke(false),onCancel=()=>invoke(true);action.addEventListener('click',onAction);cancel.addEventListener('click',onCancel);refresh();
 return Object.freeze({refresh,dispose(){if(disposed)return;disposed=true;action.removeEventListener('click',onAction);cancel.removeEventListener('click',onCancel);section.remove();}});
}
