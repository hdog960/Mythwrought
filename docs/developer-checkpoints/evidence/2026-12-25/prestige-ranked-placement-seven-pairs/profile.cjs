const {Session}=require('node:inspector');
const fs=require('node:fs');
const ses=new Session();
ses.connect();
ses.post('Profiler.enable');ses.post('Profiler.setSamplingInterval',{interval:3500});ses.post('Profiler.start');
const finish=()=>ses.post('Profiler.stop',(err,r)=>{if(r)fs.writeFileSync(process.env.PROF,JSON.stringify(r.profile));ses.disconnect()});
const timer=setTimeout(finish,75500);timer.unref();process.once('beforeExit',()=>{if(!timer._destroyed){clearTimeout(timer);finish()}})
