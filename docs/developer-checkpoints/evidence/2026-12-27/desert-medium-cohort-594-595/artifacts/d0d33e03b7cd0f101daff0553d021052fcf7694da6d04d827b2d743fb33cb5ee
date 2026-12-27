// Lossless timing-only correction for one specific Chromium single-video fragmented MP4 form.
// Does not transcode or discard samples. Unknown containers / uncertain chronology are left intact.
export function shortenRecorderPreactivationHold(source,{requestedMs,activeMs}={}) {
  if(!(source instanceof Uint8Array)||source.length>24*1024*1024||!Number.isFinite(requestedMs)||!Number.isFinite(activeMs)||
    requestedMs>10000||activeMs<2300||requestedMs-activeMs<1000)return null;
  const original=source,view=new DataView(original.buffer,original.byteOffset,original.byteLength),u32=p=>view.getUint32(p),
    u64=p=>{const n=view.getBigUint64(p);if(n>BigInt(Number.MAX_SAFE_INTEGER))throw Error('large value');return Number(n);};
  const ascii=(at,n)=>String.fromCharCode(...original.subarray(at,at+n));
  function boxes(start,end){const result=[];for(let p=start;p<end;){if(end-p<8)throw Error('truncated box');const length=u32(p),kind=ascii(p+4,4);
      if(length<8||p+length>end)throw Error('invalid box size');result.push({kind,start:p,end:p+length,data:p+8});p+=length;}return result;}
  const ordered=(rows,kinds)=>{if(rows.length!==kinds.length||rows.some((q,i)=>q.kind!==kinds[i]))throw Error('unexpected boxes');return rows;};
  const children=b=>boxes(b.data,b.end),one=(rows,kind)=>{const a=rows.filter(q=>q.kind===kind);if(a.length!==1)throw Error('unexpected '+kind);return a[0];};
  try {
    const [ftyp,moov,moof,mdat,mfra]=ordered(boxes(0,source.length),['ftyp','moov','moof','mdat','mfra']);
    const [mvhd,trak,mvex]=ordered(children(moov),['mvhd','trak','mvex']);
    const [tkhd,mdia]=ordered(children(trak),['tkhd','mdia']);
    const [mdhd,hdlr,minf]=ordered(children(mdia),['mdhd','hdlr','minf']);
    if(mvhd.end-mvhd.data!==112||tkhd.end-tkhd.data!==96||mdhd.end-mdhd.data!==36||
      u32(mvhd.data)!==0x01000000||u32(tkhd.data)!==0x01000003||u32(mdhd.data)!==0x01000000||
      ascii(hdlr.data+8,4)!=='vide')return null;
    const movieScale=u32(mvhd.data+20),mediaScale=u32(mdhd.data+20);
    if(movieScale!==1000||mediaScale!==30000)return null;
    const stsd=one(children(one(children(minf),'stbl')),'stsd');
    if(u32(stsd.data)!==0||u32(stsd.data+4)!==1||ascii(stsd.data+12,4)!=='avc1')return null;
    const [trex]=ordered(children(mvex),['trex']);if(u32(trex.data+4)!==1)return null;
    const [mfhd,traf]=ordered(children(moof),['mfhd','traf']);
    const [tfhd,tfdt,trun]=ordered(children(traf),['tfhd','tfdt','trun']);
    if(u32(tfhd.data)!==0x00020020||u32(tfhd.data+4)!==1||u32(tfdt.data)!==0x01000000||u64(tfdt.data+4)!==0||
      u32(trun.data)!==0x01000305)return null;
    const count=u32(trun.data+4),dataOffset=view.getInt32(trun.data+8),firstSampleFlags=u32(trun.data+12);
    if(count<12||count>10000||trun.end-trun.data!==16+count*8||moof.start+dataOffset!==mdat.data||firstSampleFlags!==0x02000000)return null;
    const samples=[];let total=0,bytes=0;
    for(let i=0;i<count;i++){const p=trun.data+16+i*8,duration=u32(p),size=u32(p+4);if(!duration||!size)return null;
      samples.push({p,duration,start:total});total+=duration;bytes+=size;}
    if(bytes!==mdat.end-mdat.data)return null;
    // A single reference fragment; reject altered offset/index layouts. Our edit changes no lengths or offsets.
    const [tfra,mfro]=ordered(children(mfra),['tfra','mfro']);
    if(u32(tfra.data)!==0x01000000||u32(tfra.data+4)!==1||u32(tfra.data+12)!==1||u64(tfra.data+16)!==0||
      u64(tfra.data+24)!==moof.start||u32(mfro.data+4)!==mfra.end-mfra.start)return null;
    const ms=t=>t*1000/mediaScale, ticks=t=>Math.floor(t*mediaScale/1000),totalMs=ms(total);
    // The encoded timeline must not extend beyond the actual request-stop interval. 200ms conservative
    // margin below earliest possible activation accounts for the end sample's finite duration/clock skew.
    // Never shorten any sample at or after that lower bound; preserve every real encoded frame.
    if(totalMs>requestedMs||totalMs<activeMs+1000||ms(samples.at(-1).duration)>100)return null;
    const declaredMovie=u64(mvhd.data+24),declaredTrack=u64(tkhd.data+28),declaredMedia=u64(mdhd.data+24);
    if(Math.abs(declaredMovie-totalMs)>1||declaredTrack!==declaredMovie||(declaredMedia!==declaredMovie&&declaredMedia!==total))return null;
    const safeEnd=ticks(totalMs-activeMs-200);if(safeEnd<=0)return null;
    const largest=[...samples].sort((a,b)=>b.duration-a.duration),hold=largest[0];
    if(ms(hold.duration)<1000||ms(largest[1].duration)>250||hold.duration<largest[1].duration*4||hold.start>=safeEnd)return null;
    const ordinary=samples.filter(q=>q!==hold).map(q=>q.duration).sort((a,b)=>a-b),cadence=ordinary[Math.floor(ordinary.length/2)];
    if(ms(cadence)>250||ms(cadence)<10)return null;
    // Shorten only that verified preactivation part, leaving ordinary dwell + all uncertain/active tail.
    const removable=Math.min(hold.duration-cadence,safeEnd-hold.start-cadence);if(ms(removable)<500)return null;
    const newTotal=total-removable,newMs=ms(newTotal);if(newMs<activeMs||newMs>requestedMs)return null;
    const copied=new Uint8Array(source),out=new DataView(copied.buffer);
    out.setUint32(hold.p,hold.duration-removable);out.setBigUint64(mvhd.data+24,BigInt(Math.ceil(newMs)));
    out.setBigUint64(tkhd.data+28,BigInt(Math.ceil(newMs)));out.setBigUint64(mdhd.data+24,BigInt(newTotal));
    return {bytes:copied,removedMs:ms(removable),beforeMs:totalMs,afterMs:newMs,sampleCount:count,
      holdStartMs:ms(hold.start),holdDurationMs:ms(hold.duration),safePreactivationEndMs:ms(safeEnd)};
  } catch (_) {return null;}
}
