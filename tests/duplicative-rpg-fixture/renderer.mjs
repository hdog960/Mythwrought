import {chunkCoord, meshChunk} from '../../src/voxel.mjs';
import {meshDepthSection} from '../../src/depth-mesh.mjs';
import {editAffectedChunks} from '../../src/chunks.mjs';
import {forwardVector} from '../../src/camera.mjs';
import {runtimeSectionForY} from '../../src/world-height.mjs';
import {EchoInstances, INSTANCES_PER_BATCH, INSTANCE_FLOATS} from '../../src/duplicative-rpg/echo-instances.mjs';

const VS = `#version 300 es
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aColor;
layout(location=2) in vec3 iPos;
layout(location=3) in vec2 iAngles;
uniform vec3 eye, forward, right, up;
uniform float aspect;
uniform int echo;
out vec3 color;
void main() {
  vec3 offset = aPos-eye;
  color = aColor;
  if (echo != 0) {
    float sy = sin(iAngles.x), cy = cos(iAngles.x);
    offset = iPos + vec3(aPos.x*cy+aPos.z*sy,aPos.y,-aPos.x*sy+aPos.z*cy);
    color = vec3(.26,.75,.92) * aColor;
  }
  float depth = dot(offset, forward);
  gl_Position = vec4(dot(offset,right)/aspect, dot(offset,up), 1.001*depth-.08, depth);
}`;
const FS = `#version 300 es
precision mediump float;
in vec3 color;
out vec4 outColor;
void main() { outColor = vec4(color,1.); }`;

function compile(gl, program, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
  gl.attachShader(program, shader);
  gl.deleteShader(shader);
}

export function createRenderer(canvas) {
  const gl = canvas.getContext('webgl2', {antialias:false, preserveDrawingBuffer:true});
  if (!gl) throw new Error('WebGL2 required for this test');
  const program = gl.createProgram();
  compile(gl, program, gl.VERTEX_SHADER, VS);
  compile(gl, program, gl.FRAGMENT_SHADER, FS);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  const uniform = Object.fromEntries(['eye','forward','right','up','aspect','echo'].map(
    name => [name, gl.getUniformLocation(program,name)]));
  const owners = new Map(), terrainVAO = gl.createVertexArray(), echoVAO = gl.createVertexArray();
  const instanceBuffer = gl.createBuffer(), shape = gl.createBuffer(), echo = new EchoInstances();
  const faces = [[0,1,2,3],[4,7,6,5],[0,4,5,1],[3,2,6,7],[1,5,6,2],[0,3,7,4]];
  const corners = [[-.23,0,-.14],[.23,0,-.14],[.23,1.63,-.14],[-.23,1.63,-.14],
    [-.23,0,.14],[.23,0,.14],[.23,1.63,.14],[-.23,1.63,.14]];
  const shapeData = faces.flatMap((face,i) => [0,1,2,0,2,3].flatMap(j =>
    [...corners[face[j]], ...(i % 2 ? [.85,.85,.85] : [1,1,1])]));
  function vertexAttributes(stride) {
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,3,gl.FLOAT,false,stride,0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1,3,gl.FLOAT,false,stride,12);
  }
  gl.bindVertexArray(echoVAO);
  gl.bindBuffer(gl.ARRAY_BUFFER, shape);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(shapeData), gl.STATIC_DRAW);
  vertexAttributes(24);
  gl.bindBuffer(gl.ARRAY_BUFFER, instanceBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, INSTANCES_PER_BATCH * INSTANCE_FLOATS * 4, gl.DYNAMIC_DRAW);
  for (const [index, size, offset] of [[2,3,0],[3,2,12]]) {
    gl.enableVertexAttribArray(index);
    gl.vertexAttribPointer(index,size,gl.FLOAT,false,INSTANCE_FLOATS*4,offset);
    gl.vertexAttribDivisor(index,1);
  }
  gl.bindVertexArray(null);
  gl.enable(gl.DEPTH_TEST);
  let generation = 0;

  function mark(dimension, x, z, open) {
    const cx = chunkCoord(x), cz = chunkCoord(z);
    if (open) {
      const key = JSON.stringify([dimension,cx,cz]);
      if (!owners.has(key)) owners.set(key,{dimension,cx,cz,dirty:true,mesh:null});
    }
    for (const coordinates of editAffectedChunks(x,z)) {
      const owner = owners.get(JSON.stringify([dimension,coordinates.cx,coordinates.cz]));
      if (owner) owner.dirty = true;
    }
  }
  return {
    projection() {
      for (const owner of owners.values()) if (owner.mesh) gl.deleteBuffer(owner.mesh);
      owners.clear();
      generation++;
      return {
        columns: ({dimension,columns}) => { for (const [x,z] of columns) mark(dimension,x,z,true); },
        changed: (dimension, [x,,z]) => mark(dimension,x,z,false)
      };
    },
    synchronize() { gl.finish(); },
    draw(session) {
      const width = Math.max(1,canvas.clientWidth), height = Math.max(1,canvas.clientHeight);
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width; canvas.height = height;
      }
      const {pose,dimension} = session.player, {x,y,z,yaw,pitch} = pose;
      const cx = chunkCoord(x), cz = chunkCoord(z), camera = {x, y:y+1.55,z,dimension};
      const section = runtimeSectionForY(Math.floor(y)) ?? 0, world = session.view();
      const forward = forwardVector(yaw,pitch), right = [-Math.cos(yaw),0,Math.sin(yaw)];
      const up = [right[2]*forward[1],right[0]*forward[2]-right[2]*forward[0],-right[0]*forward[1]];
      gl.viewport(0,0,width,height);
      gl.clearColor(.06,.088,.115,1);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.useProgram(program);
      gl.uniform3f(uniform.eye,x,camera.y,z);
      gl.uniform3fv(uniform.forward,forward); gl.uniform3fv(uniform.right,right);
      gl.uniform3fv(uniform.up,up);
      gl.uniform1f(uniform.aspect,width/height);
      gl.uniform1i(uniform.echo,0);
      gl.bindVertexArray(terrainVAO);
      let vertices = 0;
      for (const owner of owners.values()) {
        const {cx:a,cz:b} = owner;
        if (owner.dimension!==dimension || Math.max(Math.abs(a-cx),Math.abs(b-cz))>2) {
          if (owner.mesh) gl.deleteBuffer(owner.mesh);
          owner.mesh = null;
          continue;
        }
        if (owner.dirty || !owner.mesh || owner.section !== section) {
          const raw = section<0 ? meshDepthSection(world,a,b,section) : meshChunk(world,a,b,section);
          const data = raw;
          owner.mesh ??= gl.createBuffer();
          gl.bindBuffer(gl.ARRAY_BUFFER,owner.mesh);
          gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
          owner.section = section; owner.count = data.length/9; owner.dirty = false;
        }
        gl.bindBuffer(gl.ARRAY_BUFFER,owner.mesh);
        vertexAttributes(36);
        gl.drawArrays(gl.TRIANGLES,0,owner.count);
        vertices += owner.count;
      }
      gl.bindVertexArray(echoVAO);
      gl.uniform1i(uniform.echo,1);
      let draws = 0;
      const instances = echo.collect(session,camera,(detail,buffer,count) => {
        gl.bindBuffer(gl.ARRAY_BUFFER,instanceBuffer);
        gl.bufferSubData(gl.ARRAY_BUFFER,0,buffer,0,count*INSTANCE_FLOATS);
        gl.drawArraysInstanced(gl.TRIANGLES,0,detail==='near'?36:12,count);
        draws++;
      });
      gl.bindVertexArray(null);
      if (gl.getError() !== gl.NO_ERROR) throw new Error('Fixture WebGL draw failed');
      return {vertices,instances,draws,generation};
    }
  };
}
