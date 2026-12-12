import { forwardVector } from '../camera.mjs';
import { uploadChunkBuffer } from '../gpu-recovery.mjs';

const width = 240, height = 144;

// Draw the staged dimension owners with the game's existing terrain shader,
// while leaving the active game's framebuffer and resident buffers alone.
export function verifyAetherwildsArrivalGpu(gl, arrival, batch, { program, atPos, atColor, atUv, atMat, uniforms }) {
  const previousFramebuffer = gl.getParameter(gl.FRAMEBUFFER_BINDING);
  const previousViewport = gl.getParameter(gl.VIEWPORT);
  const previousClearColor = gl.getParameter(gl.COLOR_CLEAR_VALUE);
  const framebuffer = gl.createFramebuffer();
  const color = gl.createRenderbuffer(), depth = gl.createRenderbuffer();
  const buffers = [];
  try {
    if (!framebuffer || !color || !depth) throw Error('Aetherwilds verification framebuffer unavailable');
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
    gl.bindRenderbuffer(gl.RENDERBUFFER, color);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA8, width, height);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, color);
    gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, width, height);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE)
      throw Error('Aetherwilds verification framebuffer is incomplete');

    for (const item of batch) buffers.push({ buffer: uploadChunkBuffer(gl, item.vertices), count: item.vertices.length / 9 });
    gl.viewport(0, 0, width, height);
    gl.enable(gl.DEPTH_TEST);
    gl.useProgram(program);
    gl.uniform3fv(uniforms.uEye, [arrival.x, arrival.feet + 1.55, arrival.z]);
    gl.uniform1f(uniforms.uAspect, width / height);
    gl.uniform1f(uniforms.uTan, Math.tan(Math.PI / 5));
    gl.uniform3fv(uniforms.uFog, [.57, .69, .73]);
    gl.uniform3fv(uniforms.uSkyLight, [1, 1, 1]);
    gl.uniform1f(uniforms.uArtQuality, 1);
    gl.uniform1f(uniforms.uVeilreachWorld, 0);
    gl.uniform1f(uniforms.uCaveHaze, 0);
    gl.clearColor(0, 0, 0, 1);
    const views = [];
    for (const yaw of [-Math.PI * .75, Math.PI * .75]) {
      const pitch = -.36;
      gl.uniform3fv(uniforms.uForward, forwardVector(yaw, pitch));
      gl.uniform3fv(uniforms.uRight, [-Math.cos(yaw), 0, Math.sin(yaw)]);
      gl.uniform3fv(uniforms.uUp, [-Math.sin(pitch) * Math.sin(yaw), Math.cos(pitch), -Math.sin(pitch) * Math.cos(yaw)]);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      for (const { buffer, count } of buffers) {
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.vertexAttribPointer(atPos, 3, gl.FLOAT, false, 36, 0);
        gl.vertexAttribPointer(atColor, 3, gl.FLOAT, false, 36, 12);
        gl.vertexAttribPointer(atUv, 2, gl.FLOAT, false, 36, 24);
        gl.vertexAttribPointer(atMat, 1, gl.FLOAT, false, 36, 32);
        gl.drawArrays(gl.TRIANGLES, 0, count);
      }
      const frame = new Uint8Array(width * height * 4);
      gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, frame);
      let lit = 0, green = 0;
      for (let i = 0; i < frame.length; i += 4) {
        if (frame[i] + frame[i + 1] + frame[i + 2] > 0) lit++;
        if (frame[i + 1] > frame[i] + 8 && frame[i + 1] > frame[i + 2] + 8) green++;
      }
      views.push({ yaw, lit, green });
    }
    const error = gl.getError();
    if (error !== gl.NO_ERROR || views.some(view => view.lit < 1000 || view.green < 500))
      throw Error('Aetherwilds arrival did not render its original palette');
    return { width, height, views, error, vertices: buffers.reduce((total, owner) => total + owner.count, 0) };
  } finally {
    for (const { buffer } of buffers) gl.deleteBuffer(buffer);
    if (framebuffer) gl.deleteFramebuffer(framebuffer);
    if (color) gl.deleteRenderbuffer(color);
    if (depth) gl.deleteRenderbuffer(depth);
    gl.bindFramebuffer(gl.FRAMEBUFFER, previousFramebuffer);
    gl.viewport(...previousViewport);
    gl.clearColor(...previousClearColor);
  }
}
