// Explicit two-pass source for compact sidecar: occupancy first, drain on second.
import {PackedWallCells} from './packed-wall-cells.mjs';
export class DrainingPackedWallCells extends PackedWallCells {
 iterable(r){
  const self=this,n=r.length;let state=0;
  return {length:n,*[Symbol.iterator](){
   if(self.closed||(state!==0&&state!==2))throw Error('packed stream exhausted or busy');
   const draining=state===2;state=draining?3:1;let completed=false;
   try{
    for(let i=0;i<n;i++){
     if(self.closed)throw Error('disposed packed stream');
     const ci=i>>>12,v=r.chunks[ci][i&4095],pos=v&0xffffff,x=pos%self.w,t=Math.floor(pos/self.w),z=t%self.d,y=Math.floor(t/self.d);
     if(draining&&((i&4095)===4095||i===n-1)){r.chunks[ci]=null;self.payloadBytes-=16384;}
     yield [x,y,z,self.refs[v>>>24]];
    }
    completed=true;
   }finally{state=completed?(draining?4:2):5;if(!completed)self.dispose();}
  }};
 }
}
