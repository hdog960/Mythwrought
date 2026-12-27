// Render-only effects; host retains pose, targeting, collision and frame driver.
const ZERO=Object.freeze({vertical:0,pitch:0});
export const CAMERA_CAPS=Object.freeze({vertical:.025,pitch:Math.PI/360});
const TAU=2*Math.PI;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const finite=n=>Number.isFinite(n);
export function createCameraEffects({clearance}={}){
  let phase=0,weight=0,landing=0,suspended=0,epoch,enabled=false,reducedMotion=false;
  function reset(){phase=0;weight=0;landing=0;}
  function configure(options={}){
    enabled=options.enabled===true;reducedMotion=options.reducedMotion===true;
    if(!enabled||reducedMotion)reset();
  }
  function suspend(){suspended++;reset();let active=true;return ()=>{if(active){active=false;suspended--;reset();}};}
  function step(frame){
    if(!frame||frame.epoch===undefined||frame.epoch!==epoch){epoch=frame?.epoch;reset();return ZERO;}
    if(!enabled||reducedMotion||suspended||frame.active!==true||frame.discontinuity===true||
       !finite(frame.dt)||frame.dt<=0||frame.dt>.1||!finite(frame.distance)||frame.distance<0||frame.distance>1||
       typeof frame.grounded!=='boolean'||typeof frame.landed!=='boolean'||typeof frame.sprinting!=='boolean'){
      reset();return ZERO;
    }
    const moving=frame.grounded&&frame.distance/frame.dt>.08;
    if(moving)phase=(phase+TAU*frame.distance/(frame.sprinting?1.15:.82))%TAU;
    weight+=(Number(moving)-weight)*(-Math.expm1(-frame.dt*10));
    if(frame.landed&&frame.grounded)landing=1;
    landing*=Math.exp(-frame.dt*13);
    const vertical=clamp(Math.sin(phase)*.012*weight-.020*landing,-CAMERA_CAPS.vertical,CAMERA_CAPS.vertical);
    const pitch=clamp(Math.cos(phase)*.0025*weight-.006*landing,-CAMERA_CAPS.pitch,CAMERA_CAPS.pitch);
    const candidate=Object.freeze({vertical,pitch});
    // Fail closed unless the existing host validates both clearance and targeting.
    try{return typeof clearance==='function'&&clearance(candidate)===true?candidate:ZERO;}catch{return ZERO;}
  }
  return Object.freeze({configure,step,reset,suspend});
}
