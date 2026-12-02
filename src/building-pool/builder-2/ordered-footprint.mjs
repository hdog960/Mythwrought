// Bounded dense membership and insertion-order typed chunks; no retained string keys.
export class OrderedFootprint{
 constructor(w,d){if(!Number.isSafeInteger(w)||!Number.isSafeInteger(d)||w<1||d<1||w*d>0xffffffff)throw Error('footprint bounds');this.w=w;this.d=d;this.bits=new Uint32Array(Math.ceil(w*d/32));this.chunks=[];this.length=0;this.closed=false;}
 has(x,z){if(this.closed)throw Error('disposed footprint');if(!Number.isInteger(x)||!Number.isInteger(z)||x<0||z<0||x>=this.w||z>=this.d)return false;const k=z*this.w+x;return !!(this.bits[k>>>5]&(1<<(k&31)));}
 add(x,z){if(this.closed||!Number.isInteger(x)||!Number.isInteger(z)||x<0||z<0||x>=this.w||z>=this.d)throw Error('invalid footprint cell');if(this.has(x,z))return;const k=z*this.w+x;this.bits[k>>>5]|=1<<(k&31);if(this.length%4096===0)this.chunks.push(new Uint32Array(4096));this.chunks[this.length>>>12][this.length&4095]=k;this.length++;}
 *[Symbol.iterator](){if(this.closed)throw Error('disposed footprint');for(let i=0;i<this.length;i++){if(this.closed)throw Error('disposed footprint');const k=this.chunks[i>>>12][i&4095];yield [k%this.w,Math.floor(k/this.w)];}}
 stats(){return {cells:this.length,typedBytes:this.bits.byteLength+this.chunks.length*16384};}
 dispose(){this.bits=new Uint32Array(0);this.chunks.length=0;this.closed=true;return this.stats();}
}
