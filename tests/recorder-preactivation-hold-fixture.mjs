import { Buffer } from 'node:buffer';
const u32=n=>{const b=Buffer.alloc(4);b.writeUInt32BE(n);return b},u64=n=>{const b=Buffer.alloc(8);b.writeBigUInt64BE(BigInt(n));return b};
const box=(kind,...pieces)=>{const body=Buffer.concat(pieces);return Buffer.concat([u32(body.length+8),Buffer.from(kind),body]);};
function durationBox(kind,length,flags,scaleOffset,scale,durationOffset,duration){const b=Buffer.alloc(length);b.writeUInt32BE(flags);if(scaleOffset!==null)b.writeUInt32BE(scale,scaleOffset);b.writeBigUInt64BE(BigInt(duration),durationOffset);return box(kind,b);}
export function recorderMp4Fixture({durations=Array.from({length:51},(_,i)=>i===10?105000:i===50?1000:2400),handler='vide',trunFlags=0x01000305,offset=0,extraTrack=false,tfdt=0,firstFlags=0x02000000,declaredOffset=0}={}){
 const mediaTicks=durations.reduce((a,b)=>a+b,0),ms=Math.round(mediaTicks/30)+declaredOffset;
 const ftyp=box('ftyp',Buffer.alloc(28));const mdia=box('mdia',durationBox('mdhd',36,0x01000000,20,30000,24,ms),box('hdlr',u32(0),u32(0),Buffer.from(handler)),box('minf',box('stbl',box('stsd',u32(0),u32(1),box('avc1',Buffer.alloc(16))))));
 const trak=box('trak',durationBox('tkhd',96,0x01000003,null,0,28,ms),mdia),mvhd=durationBox('mvhd',112,0x01000000,20,1000,24,ms);
 const moov=box('moov',mvhd,trak,...(extraTrack?[trak]:[]),box('mvex',box('trex',u32(0),u32(1),Buffer.alloc(16))));
 const count=durations.length,samples=durations.map((d,i)=>Buffer.concat([u32(d),u32(128)]));
 function fragment(dataOffset){return box('moof',box('mfhd',u32(0),u32(1)),box('traf',box('tfhd',u32(0x00020020),u32(1),u32(0x01010000)),box('tfdt',u32(0x01000000),u64(tfdt)),box('trun',u32(trunFlags),u32(count),u32(dataOffset),u32(firstFlags),...samples)));}
 const moof=fragment(fragment(0).length+8+offset),mdat=box('mdat',...durations.map((_,i)=>Buffer.alloc(128,i%256))),tfra=box('tfra',u32(0x01000000),u32(1),u32(0x3f),u32(1),u64(0),u64(ftyp.length+moov.length),u32(1),u32(1),u32(1));
 const mfra=box('mfra',tfra,box('mfro',u32(0),u32(tfra.length+24)));
 return Buffer.concat([ftyp,moov,moof,mdat,mfra]);
}
