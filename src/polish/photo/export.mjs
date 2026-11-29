// Explicit local export only; the photo session owns the preview and its URL.
const extensions=Object.freeze({'image/png':'png','image/jpeg':'jpg','image/webp':'webp'});
export function createPhotoExport({session,document:doc,navigator:nav,File:FileClass=globalThis.File}={}){
  if(typeof session?.snapshot!=='function')throw TypeError('Photo session required');
  let sharing=false;
  const result=status=>Object.freeze({status});
  function preview(){
    const s=session.snapshot(),p=s.preview;
    if(s.state!=='ready'||!p||!Object.hasOwn(extensions,p.mime)||p.blob?.type!==p.mime||!Number.isSafeInteger(p.blob.size)||p.blob.size<1||p.blob.size>16*1024*1024||typeof p.url!=='string'||!p.url.startsWith('blob:'))return null;
    return p;
  }
  const name=p=>`mythwrought-photo.${extensions[p.mime]}`;
  const active=()=>nav?.userActivation?.isActive!==false;
  function save(){
    const p=preview();if(!p)return result('unavailable');
    if(sharing)return result('busy');
    if(!active())return result('gesture-required');
    let a;
    try{
      if(!doc?.body||typeof doc.createElement!=='function')return result('unsupported');
      a=doc.createElement('a');
      if(!('download' in a))return result('unsupported');
      a.href=p.url;a.download=name(p);a.hidden=true;doc.body.appendChild(a);a.click();
      return result('requested');
    }catch{return result('failed');}
    finally{a?.remove?.();}
  }
  function shareAvailable(){
    const p=preview();if(!p||sharing||typeof nav?.share!=='function'||typeof nav?.canShare!=='function'||typeof FileClass!=='function')return false;
    try{return nav.canShare({files:[new FileClass([p.blob],name(p),{type:p.mime})]})===true;}catch{return false;}
  }
  async function share(){
    const p=preview();if(!p)return result('unavailable');
    if(sharing)return result('busy');
    if(!active())return result('gesture-required');
    if(typeof nav?.share!=='function'||typeof nav?.canShare!=='function'||typeof FileClass!=='function')return result('unsupported');
    sharing=true;
    try{
      const data={files:[new FileClass([p.blob],name(p),{type:p.mime})]};
      if(nav.canShare(data)!==true)return result('unsupported');
      // Call synchronously in the user gesture; never fall back to download automatically.
      await nav.share(data);
      return result(preview()===p?'shared':'stale');
    }catch(e){return result(preview()!==p?'stale':e?.name==='AbortError'?'cancelled':'failed');}
    finally{sharing=false;}
  }
  return Object.freeze({save,share,shareAvailable});
}
