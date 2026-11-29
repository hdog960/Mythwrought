// Mount only inside a host-owned, non-HUD overlay. No global selectors or IDs.
export function mountPhotoControls({root,session,exporter,canvas,doc=root.ownerDocument,win=doc.defaultView,fixedFov=null}){
  const make=(tag,text)=>{const e=doc.createElement(tag);if(text)e.textContent=text;return e;};
  const button=text=>{const e=make('button',text);e.type='button';return e;};
  const panel=make('section');panel.setAttribute('aria-label','Photo mode');
  const enter=button('Photo mode'),exit=button('Exit photo mode'),capture=button('Capture photo');
  const label=make('label','Field of view '),fov=make('input'),value=make('output');
  label.hidden=Number.isFinite(fixedFov);
  fov.type='range';fov.min='50';fov.max='90';fov.step='1';label.append(fov,value);
  const preview=make('img');preview.alt='Captured game frame';preview.hidden=true;preview.style.maxWidth='100%';preview.style.height='auto';
  const save=button('Save photo'),share=button('Share photo'),status=make('p');
  status.setAttribute('role','status');status.setAttribute('aria-live','polite');
  panel.append(exit,capture,label,preview,save,share);root.append(enter,panel,status);
  let dead=false,frame=null,epoch=0,sharing=false,shown=null,wasOpen=false;
  const listeners=[];
  function on(target,type,fn){target.addEventListener(type,fn);listeners.push(()=>target.removeEventListener(type,fn));}
  function say(text){status.textContent=text;}
  function refresh(){
    if(dead)return;
    const s=session.snapshot(),open=['active','capturing','ready'].includes(s.state),ready=s.state==='ready';
    enter.hidden=open;panel.hidden=!open;capture.disabled=s.state==='capturing'||sharing;
    fov.disabled=s.state==='capturing';save.disabled=!ready||sharing;share.disabled=!ready||sharing||!exporter.shareAvailable();
    if(open){fov.value=String(s.fov);value.textContent=`${s.fov} degrees`;}
    if(shown!==s.preview){shown=s.preview;if(shown)preview.src=shown.url;else preview.removeAttribute('src');preview.hidden=!shown;}
    if(wasOpen&&!open){epoch++;say(s.error||'Photo mode closed.');if(!doc.hidden)enter.focus();}
    wasOpen=open;
    if(s.state==='capturing'&&frame===null)frame=win.requestAnimationFrame(()=>{frame=null;refresh();if(session.snapshot().state==='ready')say('Photo ready.');});
    else if(s.state!=='capturing'&&frame!==null){win.cancelAnimationFrame(frame);frame=null;}
  }
  function interrupt(reason){if(dead||!wasOpen)return;session.interrupt(reason);refresh();}
  on(enter,'click',()=>{if(doc.hidden)return;if(session.enter()){epoch++;say(Number.isFinite(fixedFov)?'Photo mode open · original field of view.':'Photo mode open.');refresh();exit.focus();}else{say(session.snapshot().error||'Photo mode unavailable.');refresh();}});
  on(exit,'click',()=>{session.exit();refresh();});
  on(capture,'click',()=>{if(session.capture())say(session.snapshot().state==='ready'?'Photo ready.':'Capturing photo...');else say(session.snapshot().error||'Capture unavailable.');refresh();});
  on(fov,'input',()=>{session.setFov(Number(fov.value));refresh();});
  on(save,'click',()=>{const r=exporter.save();say(r.status==='requested'?'Save requested.':`Save: ${r.status}.`);});
  on(share,'click',async()=>{if(sharing)return;const token=epoch,p=session.snapshot().preview;sharing=true;const pending=exporter.share();refresh();try{const r=await pending;if(!dead&&token===epoch&&session.snapshot().preview===p)say(`Share: ${r.status}.`);}catch{if(!dead&&token===epoch)say('Share failed.');}finally{sharing=false;refresh();}});
  on(root,'keydown',e=>{if(e.key==='Escape'&&wasOpen){e.preventDefault();interrupt('Photo mode closed.');}});
  on(doc,'visibilitychange',()=>{if(doc.hidden)interrupt('Photo mode closed while hidden.');});
  for(const event of ['pagehide','resize','orientationchange'])on(win,event,()=>interrupt(`Photo mode closed: ${event}.`));
  on(canvas,'webglcontextlost',()=>interrupt('Photo mode closed: context lost.'));
  refresh();
  return Object.freeze({refresh,interrupt,dispose(){if(dead)return;dead=true;epoch++;if(frame!==null)win.cancelAnimationFrame(frame);for(const off of listeners)off();session.dispose();preview.removeAttribute('src');enter.remove();panel.remove();status.remove();}});
}
