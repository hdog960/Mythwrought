// Ephemeral bounded exact-anchor claims. This is not a save store or global owner.
export function createSpineSiteFence30({maxSites=128}={}){
 if(!Number.isSafeInteger(maxSites)||maxSites<1||maxSites>128)throw RangeError('site cap');
 const worlds=new WeakMap();
 return Object.freeze({claim(w,p,create){
  if(!w||(typeof w!=='object'&&typeof w!=='function')||typeof create!=='function')return null;
  const a=p?.route?.[0];if(!a||![a.x,a.y,a.z].every(Number.isSafeInteger))return null;
  const key=[a.x,a.y,a.z].join(',');let sites=worlds.get(w);
  if(!sites){sites=new Map();worlds.set(w,sites);}
  if(sites.has(key)||sites.size>=maxSites)return null;
  // Reserve before constructing: recursive claim cannot pass. Roll back only failed construction.
  sites.set(key,true);let ctl;
  try{ctl=create();if(!ctl){sites.delete(key);return null;}}catch(e){sites.delete(key);throw e;}
  // Never release on close: an equivalent reissued plan must not restart the local puzzle.
  return ctl;
 }});
}
