import { forwardVector } from '../camera.mjs';
import { stageEditedChunkBuffers } from '../gpu-recovery.mjs';
import { aetherwildsRodVertices } from './aetherwilds-rod.mjs';
import { AETHERWILDS_SKY_ROUTES } from './aetherwilds-sky-access.mjs';
import { createAetherwildsStream } from './aetherwilds-stream.mjs';
import { createAetherwildsWildlife } from './aetherwilds-native-wildlife.mjs';
import { admitUpperGpuBatch, UPPER_SECTION_BYTES } from '../world-height-budget.mjs';
import { physicalRegionAt } from '../world-height.mjs';
import { BLOCK, collides } from '../voxel.mjs';

export function stageAetherwildsCrossingView(gl, terrain, mainResidents, health = null) {
  const { arrival, world } = terrain;
  const { batch } = terrain.stageArrival();
  const key = physicalRegionAt(arrival.rod.x, arrival.rod.y, arrival.rod.z).key;
  const parent = batch.find(owner => owner.key === key);
  if (!parent) throw Error('Authored return rod lacks a resident owner');
  const rodVertices = aetherwildsRodVertices(arrival.rod);
  const vertices = new Float32Array(parent.vertices.length + rodVertices.length);
  vertices.set(parent.vertices);
  vertices.set(rodVertices, parent.vertices.length);
  parent.vertices = vertices;
  const budget = admitUpperGpuBatch(mainResidents, batch);
  const initialOwners = stageEditedChunkBuffers(gl, batch);
  const markersByOwner = new Map([[key, [arrival.rod]]]);
  if (world.seed === 19) {
    for (const { marker } of AETHERWILDS_SKY_ROUTES) {
      const owner = physicalRegionAt(marker.x, marker.y, marker.z);
      const markers = markersByOwner.get(owner.key) ?? [];
      markers.push(marker);
      markersByOwner.set(owner.key, markers);
    }
  }
  const stream = createAetherwildsStream(gl, (cx, cz, section, ownerKey) => {
    const markers = markersByOwner.get(ownerKey);
    if (!markers) return terrain.meshChunk(cx, cz, section);
    const meshes = markers.map(aetherwildsRodVertices);
    const markerFloats = meshes.reduce((total, vertices) => total + vertices.length, 0);
    const output = terrain.meshChunk(cx, cz, section, UPPER_SECTION_BYTES - markerFloats * Float32Array.BYTES_PER_ELEMENT);
    const combined = new Float32Array(output.length + markerFloats);
    combined.set(output);
    let offset = output.length;
    for (const mesh of meshes) {
      combined.set(mesh, offset);
      offset += mesh.length;
    }
    return combined;
  }, mainResidents, initialOwners, budget, new Set([key]));
  const { owners, contains } = stream;
  const actorView = {
    resident: (x, y, z) => owners.has(physicalRegionAt(x, y, z)?.key),
    requestHabitat: (pose, cells) => stream.requestObservation(pose, cells, performance.now()),
  };
  let fauna, faunaError, animalFrame = { draws: 0, actors: 0 }, animationTime = 0;
  let restoredWildlife = null, wildlifePaused = false;
  const skyFog = [.57, .69, .73], caveFog = [.053, .068, .088];
  const landing = Object.freeze({ dimension: arrival.dimension, x: Math.floor(arrival.x), y: arrival.feet, z: Math.floor(arrival.z) });
  function ready() {
    return !gl.isContextLost() && [...owners.values()].every(owner => owner.count === 0 || gl.isBuffer(owner.buffer));
  }
  function inspectRod(rod) {
    if (!ready() || !owners.has(physicalRegionAt(rod.x, rod.y, rod.z).key) ||
        !contains({ x: arrival.x, feet: arrival.feet, z: arrival.z })) return null;
    const safe = world.get(rod.x, rod.y - 1, rod.z) !== BLOCK.AIR &&
      !collides(world, arrival.x, arrival.feet, arrival.z) && collides(world, arrival.x, arrival.feet - .05, arrival.z);
    return { loaded: true, rod: true, safe, landing };
  }
  function draw(player, width, height, program, attributes, uniforms, dt) {
    if (!ready()) return 0;
    stream.refresh(performance.now());
    const { yaw, pitch } = player;
    const shade = Math.max(0, Math.min(1, (-player.feet - 3) / 12));
    const fog = shade === 0 ? skyFog : skyFog.map((color, index) => color + (caveFog[index] - color) * shade);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, width, height);
    gl.clearColor(...fog, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.useProgram(program);
    gl.uniform3fv(uniforms.uEye, [player.x, player.feet + 1.55, player.z]);
    gl.uniform3fv(uniforms.uForward, forwardVector(yaw, pitch));
    gl.uniform3fv(uniforms.uRight, [-Math.cos(yaw), 0, Math.sin(yaw)]);
    gl.uniform3fv(uniforms.uUp, [-Math.sin(pitch) * Math.sin(yaw), Math.cos(pitch), -Math.sin(pitch) * Math.cos(yaw)]);
    gl.uniform1f(uniforms.uAspect, width / height);
    gl.uniform1f(uniforms.uTan, Math.tan(Math.PI / 5));
    gl.uniform3fv(uniforms.uFog, fog);
    gl.uniform3fv(uniforms.uSkyLight, [1, 1, 1]);
    gl.uniform1f(uniforms.uArtQuality, 1);
    gl.uniform1f(uniforms.uVeilreachWorld, 0);
    gl.uniform1f(uniforms.uCaveHaze, shade);
    let total = 0;
    for (const { buffer, count } of owners.values()) {
      if (!buffer || !count) continue;
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.vertexAttribPointer(attributes.atPos, 3, gl.FLOAT, false, 36, 0);
      gl.vertexAttribPointer(attributes.atColor, 3, gl.FLOAT, false, 36, 12);
      gl.vertexAttribPointer(attributes.atUv, 2, gl.FLOAT, false, 36, 24);
      gl.vertexAttribPointer(attributes.atMat, 1, gl.FLOAT, false, 36, 32);
      gl.drawArrays(gl.TRIANGLES, 0, count);
      total += count;
    }
    if (!fauna && !faunaError) {
      try { fauna = createAetherwildsWildlife(gl, terrain, actorView, restoredWildlife, health); }
      catch (error) { faunaError = error.message; }
    }
    if (fauna) {
      if (!wildlifePaused && dt > 0) {
        animationTime += dt;
        fauna.advance(player, dt);
      }
      animalFrame = fauna.draw({ eye: [player.x, player.feet + 1.55, player.z],
        forward: forwardVector(yaw, pitch), right: [-Math.cos(yaw), 0, Math.sin(yaw)],
        up: [-Math.sin(pitch) * Math.sin(yaw), Math.cos(pitch), -Math.sin(pitch) * Math.cos(yaw)],
        light: [1, 1, 1], fog, aspect: width / height, time: animationTime,
        restoreProgram: program });
    }
    return total;
  }
  return Object.freeze({ world, arrival, budget, ready, contains, inspectRod, draw,
    approach: stream.approach, preparePosition: stream.preparePosition, prepareTransfer: stream.prepareTransfer,
    stats: stream.stats,
    requestRefresh: stream.requestRefresh, requestObservation: stream.requestObservation,
    resident: actorView.resident,
    wildlife: () => ({ meadowGlider: null, barkLantern: null, prismHopper: null, sporeSkitter: null,
      mireWraithling: null, duneHornback: null, petalRunner: null, thornMaw: null, ...fauna?.snapshot(),
      error: faunaError ?? null, ...animalFrame }),
    authorizesDamage: (event, player) => fauna?.authorizesDamage(event, player) === true,
    aimedHostile: (eye, forward) => fauna?.aimedHostile(eye, forward) ?? null,
    aimedWorkplaceActor: (eye, forward) => fauna?.aimedWorkplaceActor(eye, forward) ?? null,
    applyStrike: (id, before, after) => fauna?.applyStrike(id, before, after) === true,
    captureWildlife: () => fauna?.checkpoint() ?? restoredWildlife,
    restoreWildlife(checkpoint) {
      if (!fauna) restoredWildlife = checkpoint;
    },
    recoverWildlife(checkpoint) {
      fauna?.close();
      fauna = null;
      faunaError = null;
      restoredWildlife = checkpoint;
    },
    pauseWildlife(paused) { wildlifePaused = paused; },
    close() {
      fauna?.close();
      if (!gl.isContextLost()) for (const { buffer } of owners.values()) if (buffer && gl.isBuffer(buffer)) gl.deleteBuffer(buffer);
    },
  });
}
