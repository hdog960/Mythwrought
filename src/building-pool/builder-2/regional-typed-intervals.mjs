// Builder 2 S09 isolated typed interval staging; no per-run JS arrays.
// Maximum 4096 disjoint intervals per section, geometric growth, exact code preservation.
export class TypedRegionalIntervals{
 constructor(){this.length=0;this.data=new Uint16Array(24);}
 get capacityBytes(){return this.data.byteLength;}
 insert(i,c){
  if(!Number.isInteger(i)||i<0||i>=4096||!Number.isInteger(c)||c<1||c>255)throw Error('invalid cell');
  let lo=0,hi=this.length;const a=this.data;
  while(lo<hi){const m=(lo+hi)>>>1;if(a[m*3]<i)lo=m+1;else hi=m;}
  const j=lo*3,l=j-3,hasL=lo>0,hasR=lo<this.length;
  if((hasL&&a[l+1]>i)||(hasR&&a[j]===i))throw Error('duplicate cell');
  const left=hasL&&a[l+1]===i&&a[l+2]===c,right=hasR&&a[j]===i+1&&a[j+2]===c;
  if(left&&right){a[l+1]=a[j+1];a.copyWithin(j,j+3,this.length*3);this.length--;return;}
  if(left){a[l+1]=i+1;return;}if(right){a[j]=i;return;}
  if(this.length===4096)throw Error('section interval capacity');
  if((this.length+1)*3>a.length){const b=new Uint16Array(Math.min(4096*3,a.length*2));b.set(a.subarray(0,this.length*3));this.data=b;}
  const b=this.data;b.copyWithin(j+3,j,this.length*3);b[j]=i;b[j+1]=i+1;b[j+2]=c;this.length++;
 }
 encode(){
  if(this.length*6>=4096){const data=new Uint8Array(4096);for(let j=0;j<this.length*3;j+=3)data.fill(this.data[j+2],this.data[j],this.data[j+1]);return {kind:'dense',data};}
  const data=new Uint16Array(this.length*3);for(let j=0;j<data.length;j+=3){data[j]=this.data[j];data[j+1]=this.data[j+1]-this.data[j];data[j+2]=this.data[j+2];}return {kind:'runs',data};
 }
}
