import assert from 'node:assert/strict';
import { createHash, webcrypto } from 'node:crypto';
import test from 'node:test';
import { waitForStagedController } from './helpers/nonblock-staged-controller.mjs';

const expected = 'fixture-repair';
const repairedBytes = 'the source exact repaired worker';
const digest = createHash('sha256').update(repairedBytes).digest('hex');

class Worker extends EventTarget {
  scriptURL = 'http://127.0.0.1/sw-nonblock-stage.js?nonblock-staging=1';
  state = 'activated';
  constructor(version) {
    super();
    this.version = version;
  }
  changeState(state) {
    this.state = state;
    this.dispatchEvent(new Event('statechange'));
  }
  postMessage(message, [reply]) {
    assert.equal(message, 'verify-staged-recovery-controller');
    if (this.version) reply.postMessage(this.version);
  }
}

class Channel {
  port1 = { close() {} };
  port2 = { close() {}, postMessage: data => this.port1.onmessage({ data }) };
}

function controlledStage({ response = repairedBytes, onUpdate = () => {}, cold = false } = {}) {
  const actions = [];
  const registration = new EventTarget();
  const original = new Worker(cold ? expected : null);
  const serviceWorker = Object.assign(new EventTarget(), {
    controller: original,
    getRegistration: async () => registration,
  });
  registration.active = original;
  registration.update = async () => {
    actions.push('check');
    await onUpdate({ registration, serviceWorker });
  };
  let now = 0;
  const platform = {
    navigator: { serviceWorker },
    performance: { now: () => now },
    async fetch(url, options) {
      actions.push('fetch');
      assert.equal(url.searchParams.get('verify-stage-repair'), expected);
      assert.equal(url.searchParams.get('nonblock-staging'), '1');
      assert.equal(options.cache, 'no-store');
      assert.equal(options.redirect, 'error');
      return new Response(response);
    },
    crypto: webcrypto, AbortController, MessageChannel: Channel,
    setTimeout(run, ms) {
      const timer = { canceled: false };
      // The fake fetch settles directly. Only controller probes and polling
      // advance this clock.
      if (ms <= 750) queueMicrotask(() => {
        if (!timer.canceled) {
          now += ms;
          run();
        }
      });
      return timer;
    },
    clearTimeout(timer) { timer.canceled = true; },
  };
  return { platform, actions, serviceWorker, original };
}

function identifyCandidate(serviceWorker, source, version) {
  const message = Object.defineProperties(new Event('message'), {
    source: { value: source },
    data: { value: { type: 'verify-staged-recovery-installer', version } },
  });
  serviceWorker.dispatchEvent(message);
}

function publishCandidate({ registration, serviceWorker }, valid, version = expected) {
  const worker = new Worker(version);
  worker.state = 'installing';
  registration.installing = worker;
  registration.dispatchEvent(new Event('updatefound'));
  if (version) identifyCandidate(serviceWorker, worker, version);
  worker.changeState(valid ? 'activated' : 'redundant');
  registration.installing = null;
  if (valid) {
    registration.active = worker;
    serviceWorker.controller = worker;
  }
}

test('a resolved update without a candidate can recheck the online repaired source once', async () => {
  let checks = 0;
  const { platform, actions } = controlledStage({
    onUpdate: state => { if (++checks === 2) publishCandidate(state, true); },
  });
  const result = await waitForStagedController({ expected, repairedWorkerSha256: digest }, platform);
  assert.deepEqual(actions, ['fetch', 'check', 'check']);
  assert.equal(result.networkSha256, digest);
  assert.deepEqual(result.candidates, [{ states: ['installing', 'activated'], version: expected }]);
});

test('a rejected installation retains the original controller and remains a failure', async () => {
  const { platform, actions, serviceWorker, original } = controlledStage({
    onUpdate: state => publishCandidate(state, false),
  });
  await assert.rejects(waitForStagedController({ expected, repairedWorkerSha256: digest }, platform),
    /repaired staged worker became redundant.*"installing","redundant"/);
  assert.deepEqual(actions, ['fetch', 'check']);
  assert.equal(serviceWorker.controller, original);
});

test('a stale redundant candidate does not terminate a later independently identified repair', async () => {
  let checks = 0;
  const { platform, actions } = controlledStage({
    onUpdate: state => {
      if (++checks === 1) publishCandidate(state, false, 'fixture-broken');
      else publishCandidate(state, true);
    },
  });
  const result = await waitForStagedController({ expected, repairedWorkerSha256: digest }, platform);
  assert.deepEqual(actions, ['fetch', 'check', 'check']);
  assert.deepEqual(result.candidates, [
    { states: ['installing', 'redundant'], version: 'fixture-broken' },
    { states: ['installing', 'activated'], version: expected },
  ]);
});

test('unknown redundancy consumes the controller deadline without being called a repaired failure', async () => {
  const { platform, actions, serviceWorker, original } = controlledStage({
    onUpdate: state => publishCandidate(state, false, null),
  });
  await assert.rejects(waitForStagedController({ expected, repairedWorkerSha256: digest }, platform),
    /Controlling staged worker did not report fixture-repair.*"installing","redundant"/);
  assert.deepEqual(actions, ['fetch', 'check', 'check']);
  assert.equal(platform.performance.now(), 90000);
  assert.equal(serviceWorker.controller, original);
});

test('an observed installation continues through activation without another update request', async () => {
  let candidate, registration, serviceWorker;
  const { platform, actions, original } = controlledStage({
    onUpdate: state => {
      ({ registration, serviceWorker } = state);
      candidate = new Worker(expected);
      candidate.state = 'installing';
      registration.installing = candidate;
      registration.dispatchEvent(new Event('updatefound'));
      identifyCandidate(serviceWorker, candidate, expected);
    },
  });
  original.postMessage = () => assert.fail('The repair must leave the incumbent worker idle');
  const schedule = platform.setTimeout;
  let polls = 0;
  platform.setTimeout = (run, delay) => schedule(() => {
    if (delay === 300) {
      if (++polls === 1) {
        candidate.changeState('installed');
        registration.installing = null;
        registration.waiting = candidate;
      } else if (polls === 2) {
        candidate.changeState('activated');
        registration.waiting = null;
        registration.active = candidate;
        serviceWorker.controller = candidate;
      }
    }
    run();
  }, delay);
  const result = await waitForStagedController({ expected, repairedWorkerSha256: digest }, platform);
  assert.deepEqual(actions, ['fetch', 'check']);
  assert.deepEqual(result.candidates, [{ states: ['installing', 'installed', 'activated'], version: expected }]);
});

test('incorrect online worker bytes cannot enter the browser update lifecycle', async () => {
  const { platform, actions, serviceWorker, original } = controlledStage({ response: 'stale source' });
  await assert.rejects(waitForStagedController({ expected, repairedWorkerSha256: digest }, platform),
    /Network bytes differ from the repaired staged worker/);
  assert.deepEqual(actions, ['fetch']);
  assert.equal(serviceWorker.controller, original);
});

test('cold verification only accepts the expected controlling worker echo', async () => {
  const valid = controlledStage({ cold: true });
  assert.equal((await waitForStagedController({ expected }, valid.platform)).expected, expected);
  assert.deepEqual(valid.actions, []);
  const stale = controlledStage();
  await assert.rejects(waitForStagedController({ expected }, stale.platform),
    /Controlling staged worker did not report fixture-repair/);
  assert.deepEqual(stale.actions, []);
});
