import assert from 'node:assert/strict';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { observeCloudwellSettlementInput } from './helpers/cloudwell-settlement-input.mjs';

test('held stock input resumes when the exact settlement becomes readable after its writer event', () => {
  const seed = 27206;
  const site = 'civ:surface-v1:27206:0:0';
  const name = 'Willowfield';
  const scene = { dataset: { ordinaryVillagePhase: 'building', mobWriter: 'pending' } };
  const pose = { seed, x: 261.9, feet: 10.0006, z: 263.9, onGround: true, creative: false };
  const listeners = new Map(), events = [], frames = new Map();
  let readAcceptance, inspectMutation, frameId = 0;
  const document = {
    querySelector: selector => selector === '#scene' ? scene : { textContent: name + ' nearby' },
    addEventListener: (type, callback) => listeners.set(type, callback),
    removeEventListener: type => listeners.delete(type),
    dispatchEvent(event) {
      events.push(event.type);
      listeners.get(event.type)?.(event);
    },
  };
  const observer = runInNewContext('(' + observeCloudwellSettlementInput.toString() + ')', {
    document,
    window: { __mythwroughtTest: { m5ObservedPose: () => pose,
      ordinarySettlementStatus: () => ({ saveLease: true }), ordinaryVillageAcceptance: () => readAcceptance } },
    MutationObserver: class {
      constructor(callback) { inspectMutation = callback; }
      observe() {}
      disconnect() {}
    },
    KeyboardEvent: class {
      constructor(type, options) { Object.assign(this, { type }, options); }
    },
    requestAnimationFrame(callback) { frames.set(++frameId, callback); return frameId; },
    cancelAnimationFrame: id => frames.delete(id),
  })({ seed, site, name });
  const runFrame = () => {
    const [id, frame] = frames.entries().next().value;
    frames.delete(id);
    frame();
  };

  listeners.get('keydown')({ type: 'keydown', code: 'KeyW' });
  inspectMutation();
  Object.assign(scene.dataset, { ordinaryVillagePhase: 'placed', mobWriter: 'active' });
  inspectMutation();
  assert.equal(observer.transitions.length, 1);
  assert.equal(observer.transitions[0].posePreserved, true);
  assert.equal(observer.transitions[0].writerReady, false);
  readAcceptance = { site: { site: 'civ:surface-v1:27206:1:0' }, name, phase: 'placed' };
  runFrame();
  assert.deepEqual(events, []);
  readAcceptance = { site: { site }, name, phase: 'placed' };
  runFrame();
  assert.deepEqual(events, ['keyup', 'keydown']);
  assert.equal(observer.transitions[0].writerReady, true);
  assert.equal(observer.transitions[0].rearmed, true);
  assert.equal(frames.size, 0);
  observer.close();
  assert.equal(listeners.size, 0);
});
