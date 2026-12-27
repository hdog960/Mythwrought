// Compose existing photo authority with the existing cosmetic camera controller.
// Host retains recorder arbitration, actual controls, HUD, FOV and draw ownership.
export function withCameraSuspension(host,camera){
 if(typeof host?.acquire!=='function'||typeof host?.afterDraw!=='function'||typeof camera?.suspend!=='function')throw new TypeError('photo host and camera required');
 let held=false;
 function acquire(){
  if(held)return null;
  const lease=host.acquire();
  if(!lease)return null;
  let resume;
  try{
   if(typeof lease.release!=='function'||typeof lease.setFov!=='function'||!Number.isFinite(lease.originalFov))throw Error('invalid host lease');
   resume=camera.suspend();if(typeof resume!=='function')throw Error('invalid camera suspension');
   held=true;
   let released=false;
   return Object.freeze({originalFov:lease.originalFov,setFov(value){return !released&&lease.setFov(value)===true;},release(){
    if(released)return;released=true;
    try{lease.release();}finally{try{resume();}finally{held=false;}}
   }});
  }catch(error){try{lease.release?.();}finally{if(typeof resume==='function')resume();held=false;}throw error;}
 }
 return Object.freeze({acquire,afterDraw(callback){return host.afterDraw(callback);}});
}
