// Insert into the host's existing scrollable settings sheet; no global DOM listeners.
const fields=Object.freeze([
 ['sfxGain','Sound effects volume','range'],['sfxMuted','Mute sound effects','checkbox'],
 ['ambienceGain','Environmental sound volume','range'],['ambienceMuted','Mute environmental sound','checkbox'],
 ['particles','World particles','checkbox'],['cameraMotion','Camera motion','checkbox'],['reducedMotion','Reduce motion','checkbox']
]);
export function installImmersionPanel({container,controller,mediaQuery}={}){
 const doc=container?.ownerDocument;if(!doc||typeof controller?.set!=='function'||typeof controller?.snapshot!=='function'||typeof controller?.setSystemReducedMotion!=='function')throw new TypeError('settings host required');
 const panel=doc.createElement('fieldset'),legend=doc.createElement('legend');legend.textContent='Immersion';panel.append(legend);
 const status=doc.createElement('p');status.setAttribute('role','status');const controls=new Map(),handlers=[];let disposed=false;
 function sync(){if(disposed)return;const s=controller.snapshot();for(const [key,input] of controls){if(input.type==='checkbox')input.checked=s[key];else input.value=String(Math.round(s[key]*100));}status.textContent=s.effectiveReducedMotion?'Reduced motion is active. Camera and particle motion are suppressed.':'';}
 for(const [key,name,type] of fields){const label=doc.createElement('label'),input=doc.createElement('input'),caption=doc.createElement('span');caption.textContent=name;input.type=type;if(type==='range'){input.min='0';input.max='100';input.step='1';}label.append(caption,input);panel.append(label);controls.set(key,input);
  const change=()=>{const value=type==='checkbox'?input.checked:Number(input.value)/100;const ok=controller.set(key,value);sync();if(!ok)status.textContent='Setting unavailable; previous value retained.';};
  input.addEventListener('change',change);handlers.push([input,change]);}
 panel.append(status);container.append(panel);
 const mediaChanged=()=>{controller.setSystemReducedMotion(mediaQuery.matches===true);sync();};
 if(mediaQuery){mediaChanged();mediaQuery.addEventListener?.('change',mediaChanged);}
 sync();
 function dispose(){if(disposed)return;disposed=true;for(const [input,fn] of handlers)input.removeEventListener('change',fn);mediaQuery?.removeEventListener?.('change',mediaChanged);panel.remove();}
 return Object.freeze({sync,dispose});
}
