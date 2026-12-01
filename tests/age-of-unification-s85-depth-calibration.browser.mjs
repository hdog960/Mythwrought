// Isolated calibration of the S82/S83 24-bit RGB depth readback path.
// Does not replace the historical analytical world-face oracle.
export function run(){
 let assertions=0;const eq=(a,b)=>{assertions++;if(a!==b)throw Error('assert '+assertions+': '+a+' != '+b);};
 const N=32,M=16777215,canvas=document.createElement('canvas');canvas.width=N;canvas.height=N;
 const gl=canvas.getContext('webgl2',{antialias:false,preserveDrawingBuffer:true});eq(!!gl,true);gl.viewport(0,0,N,N);gl.disable(gl.DITHER);
 const subpixelBits=gl.getParameter(gl.SUBPIXEL_BITS),fb=gl.createFramebuffer(),color=gl.createTexture(),depth=gl.createTexture(),vao=gl.createVertexArray(),buffer=gl.createBuffer();
 const tex=(t,fmt)=>{gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,fmt,N,N);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);};
 tex(color,gl.RGBA8);tex(depth,gl.DEPTH_COMPONENT24);gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,color,0);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,depth,0);eq(gl.checkFramebufferStatus(gl.FRAMEBUFFER),gl.FRAMEBUFFER_COMPLETE);
 const make=(vs,fs)=>{const p=gl.createProgram();for(const [t,s] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(h));gl.attachShader(p,h);gl.deleteShader(h);}gl.linkProgram(p);eq(gl.getProgramParameter(p,gl.LINK_STATUS),true);return p;};
 const encode='vec4 encode(float z){uint n=uint(round(clamp(z,0.,1.)*16777215.));return vec4(float(n&255u),float((n>>8u)&255u),float((n>>16u)&255u),255.)/255.;}';
 const prefix='#version 300 es\nprecision highp float;precision highp int;out vec4 outColor;';
 const write=make('#version 300 es\nlayout(location=0) in vec3 pos;void main(){gl_Position=vec4(pos,1.);}',prefix+encode+'void main(){outColor=encode(gl_FragCoord.z);}');
 const sample=make('#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}',prefix+'uniform highp sampler2D t;'+encode+'void main(){outColor=encode(texelFetch(t,ivec2(gl_FragCoord.xy),0).r);}');
 const read=()=>{const a=new Uint8Array(N*N*4);gl.readPixels(0,0,N,N,gl.RGBA,gl.UNSIGNED_BYTE,a);eq(gl.getError(),gl.NO_ERROR);return a;};
 const num=(a,i)=>a[i]+256*a[i+1]+65536*a[i+2];
 const draws=[{name:'constant-quarter',v:[[0,0,.25],[64,0,.25],[0,64,.25]]},{name:'constant-near-one',v:[[0,0,.9375],[64,0,.9375],[0,64,.9375]]},{name:'aligned-slope',v:[[2.25,2.25,.25],[28.75,4.25,.5],[4.25,28.75,.75]]},{name:'subpixel-slope',v:[[2.25+1/1024,2.25-1/1024,.25],[28.75-1/1024,4.25+1/1024,.5],[4.25+1/1024,28.75-1/1024,.75]]}];
 const bary=(a,b,c,x,y)=>{const den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]),u=((b[1]-c[1])*(x-c[0])+(c[0]-b[0])*(y-c[1]))/den,v=((c[1]-a[1])*(x-c[0])+(a[0]-c[0])*(y-c[1]))/den;return [u,v,1-u-v];};
 let samples=0,maxEncodeError=0;const results=[];
 try{for(const {name,v} of draws){
  gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.clearColor(0,0,0,0);gl.clearDepth(1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.useProgram(write);gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(v.flatMap(([x,y,z])=>[2*x/N-1,2*y/N-1,2*z-1])),gl.STREAM_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,12,0);gl.drawArrays(gl.TRIANGLES,0,3);const fragment=read();
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.disable(gl.DEPTH_TEST);gl.useProgram(sample);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,depth);gl.uniform1i(gl.getUniformLocation(sample,'t'),0);gl.drawArrays(gl.TRIANGLES,0,3);const actual=read();
  let count=0,encodeMax=0,idealMax=0,idealSum=0,snappedMax=0,snappedSum=0;const grid=2**subpixelBits,snapped=v.map(([x,y,z])=>[Math.round(x*grid)/grid,Math.round(y*grid)/grid,z]);
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
   const i=(y*N+x)*4,w=bary(...v,x+.5,y+.5);if(w.some(q=>q<.02)||fragment[i+3]!==255)continue;
   const wanted=Math.round(w.reduce((n,q,k)=>n+q*v[k][2],0)*M),sw=bary(...snapped,x+.5,y+.5),snap=Math.round(sw.reduce((n,q,k)=>n+q*v[k][2],0)*M),a=num(actual,i),b=num(fragment,i);
   const e=Math.abs(a-b),d=Math.abs(a-wanted),s=Math.abs(a-snap);encodeMax=Math.max(encodeMax,e);idealMax=Math.max(idealMax,d);idealSum+=d;snappedMax=Math.max(snappedMax,s);snappedSum+=s;count++;
  }eq(count>0,true);eq(encodeMax<=2,true);samples+=count;maxEncodeError=Math.max(maxEncodeError,encodeMax);results.push({name,count,encodeMax,idealMax,idealSum,snappedMax,snappedSum});
 }return {assertions,samples,subpixelBits,maxEncodeError,results};
 }finally{gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.deleteFramebuffer(fb);gl.deleteTexture(color);gl.deleteTexture(depth);gl.deleteVertexArray(vao);gl.deleteBuffer(buffer);gl.deleteProgram(write);gl.deleteProgram(sample);}
}
