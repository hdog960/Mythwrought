// Actual DOM status element for the isolated Resonance candidate. Host owns mount.
const count=n=>Number.isSafeInteger(n)&&n>=0;
export function circuitStatusLabels(metrics){
 if(!metrics||!['produced','used','stored','missing'].every(k=>count(metrics[k])))throw Error('invalid circuit metrics');
 return Object.freeze({state:metrics.missing>0?'POWER LOW':'POWER OK',labels:Object.freeze(['IN '+metrics.produced,'OUT '+metrics.used,'BANK '+metrics.stored,'NEED '+metrics.missing])});
}
export function mountCircuitStatus(host){
 if(!host||!host.ownerDocument||typeof host.appendChild!=='function')throw Error('invalid status host');
 const doc=host.ownerDocument,root=doc.createElement('section'),state=doc.createElement('strong'),values=doc.createElement('span');
 root.setAttribute('aria-label','Resonance energy');root.setAttribute('role','status');root.setAttribute('aria-live','polite');
 Object.assign(root.style,{boxSizing:'border-box',position:'absolute',top:'max(8px, env(safe-area-inset-top))',left:'50%',transform:'translateX(-50%)',width:'min(196px, 29vw)',maxWidth:'calc(100% - 16px)',padding:'4px 6px',borderRadius:'6px',background:'rgba(18,27,39,.88)',color:'#b8f1fa',font:'600 11px system-ui,sans-serif',textAlign:'center',pointerEvents:'none',zIndex:'1'});
 Object.assign(values.style,{display:'block',fontSize:'10px',lineHeight:'14px',overflowWrap:'anywhere'});
 root.appendChild(state);root.appendChild(values);host.appendChild(root);
 let prior='';
 return Object.freeze({update(metrics){const v=circuitStatusLabels(metrics),key=JSON.stringify(v);if(key===prior)return false;prior=key;state.textContent=v.state;state.style.color=metrics.missing?'#ffd17a':'#b8f1fa';values.textContent=v.labels.join(' · ');return true;},remove(){root.remove();}});
}
