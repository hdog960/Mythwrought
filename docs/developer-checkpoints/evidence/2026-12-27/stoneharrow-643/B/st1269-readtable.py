# Closed Chromium local-storage table reader. No DB open, compaction or writes.
import sys,ctypes as c,struct,json,base64,pathlib
snappy=c.CDLL('libsnappy.so.1')
crc=[]
for n in range(256):
 for _ in range(8):n=(n>>1)^(0x82f63b78 if n&1 else 0)
 crc.append(n)
def checksum(b):
 h=0xffffffff
 for v in b:h=crc[(h^v)&255]^(h>>8)
 h^=0xffffffff
 return (((h>>15)|(h<<17))+0xa282ead8)&0xffffffff
def var(b,i):
 x=0
 for shift in range(0,70,7):
  v=b[i];i+=1;x|=(v&127)<<shift
  if v<128:return x,i
 raise ValueError('varint')
def handle(b,i):
 a,i=var(b,i);n,i=var(b,i);return a,n,i
def block(t,a,n):
 b=t[a:a+n];typ=t[a+n];assert typ in (0,1) and checksum(t[a:a+n+1])==struct.unpack_from('<I',t,a+n+1)[0]
 if typ:
  l=c.c_size_t()
  assert snappy.snappy_uncompressed_length(b,c.c_size_t(n),c.byref(l))==0
  assert l.value<20000000
  buf=c.create_string_buffer(l.value)
  assert snappy.snappy_uncompress(b,c.c_size_t(n),buf,c.byref(l))==0
  b=buf.raw[:l.value]
 end=len(b)-4*(1+struct.unpack_from('<I',b,len(b)-4)[0]);i=0;k=b''
 while i<end:
  shared,i=var(b,i);suffix,i=var(b,i);size,i=var(b,i)
  assert shared<=len(k) and i+suffix+size<=end
  k=k[:shared]+b[i:i+suffix];i+=suffix
  yield k,b[i:i+size];i+=size
 assert i==end
out=[]
for path in sorted(pathlib.Path(sys.argv[1]).glob('*.ldb')):
 t=path.read_bytes();assert t[-8:]==bytes.fromhex('57fb808b247547db')
 _,_,i=handle(t,len(t)-48);a,n,_=handle(t,i)
 for _,v in block(t,a,n):
  off,size,i=handle(v,0);assert i==len(v)
  for k,v in block(t,off,size):
   tag=int.from_bytes(k[-8:],'little');assert tag&255 in (1,0)
   out.append(dict(file=path.name,seq=tag>>8,key=k[:-8].hex(),value=v.hex() if tag&1 and b'-workday-' in k else None))
print(json.dumps(out))
