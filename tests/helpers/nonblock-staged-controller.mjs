export async function waitForStagedController({ expected, repairedWorkerSha256 }, platform = globalThis) {
  const serviceWorker = platform.navigator.serviceWorker;
  const registration = await serviceWorker.getRegistration();
  const previousActive = registration?.active;
  const deadline = platform.performance.now() + 90000;
  const diagnostics = { expected, updates: [], candidates: [] };
  const candidates = new Map();
  const listeners = new platform.AbortController();
  const remaining = () => Math.max(0, deadline - platform.performance.now());
  const fail = message => {
    throw new Error(message + ' ' + JSON.stringify(diagnostics));
  };

  const observeCandidate = worker => {
    if (!worker) return undefined;
    if (candidates.has(worker)) return candidates.get(worker);
    const record = { states: [] };
    candidates.set(worker, record);
    diagnostics.candidates.push(record);
    const reportState = () => {
      if (record.states.at(-1) !== worker.state) record.states.push(worker.state);
    };
    worker.addEventListener('statechange', reportState, { signal: listeners.signal });
    reportState();
    return record;
  };

  function receiveCandidateIdentity(event) {
    if (event.data?.type !== 'verify-staged-recovery-installer' ||
        !event.source || event.source.scriptURL !== previousActive?.scriptURL) return;
    observeCandidate(event.source).version = event.data.version;
  }

  function requestUpdate() {
    const request = { state: 'pending' };
    diagnostics.updates.push(request);
    void Promise.resolve().then(() => registration.update()).then(() => {
      request.state = 'resolved';
      observeCandidate(registration.installing);
      observeCandidate(registration.waiting);
    }, error => {
      request.state = 'rejected';
      request.reason = String(error?.message || error);
    });
  }

  async function verifyRepairedSource() {
    if (!registration?.active) fail('The prior staged worker is no longer active');
    const url = new URL(registration.active.scriptURL);
    // The stock worker bypasses this query, so it proves that the formerly
    // offline client can reach the exact published repair over the network.
    url.searchParams.set('verify-stage-repair', expected);
    const abort = new platform.AbortController();
    const timer = platform.setTimeout(() => abort.abort(), remaining());
    try {
      const response = await platform.fetch(url, { cache: 'no-store', redirect: 'error', signal: abort.signal });
      if (!response.ok) fail('The repaired staged worker is unavailable over the network');
      const hash = await platform.crypto.subtle.digest('SHA-256', await response.arrayBuffer());
      const sha = Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, '0')).join('');
      diagnostics.networkSha256 = sha;
      if (sha !== repairedWorkerSha256) fail('Network bytes differ from the repaired staged worker');
    } finally {
      platform.clearTimeout(timer);
    }
  }

  const readVersion = worker => new Promise(resolve => {
    const channel = new platform.MessageChannel();
    const finish = reply => {
      platform.clearTimeout(timer);
      channel.port1.close();
      resolve(reply);
    };
    const timer = platform.setTimeout(finish, Math.min(750, remaining()));
    channel.port1.onmessage = event => finish(event.data);
    try {
      worker.postMessage('verify-staged-recovery-controller', [channel.port2]);
    } catch (error) {
      channel.port2.close();
      if (worker.state !== 'redundant') diagnostics.messageError = String(error?.message || error);
      finish();
    }
  });

  try {
    if (repairedWorkerSha256) {
      if (!registration) fail('The staged worker registration is missing');
      registration.addEventListener('updatefound', () => observeCandidate(registration.installing),
        { signal: listeners.signal });
      serviceWorker.addEventListener('message', receiveCandidateIdentity, { signal: listeners.signal });
      observeCandidate(registration.installing);
      observeCandidate(registration.waiting);
      await verifyRepairedSource();
      requestUpdate();
    }
    while (remaining() > 0) {
      const worker = serviceWorker.controller;
      // A repair must take control from the previous worker. Probing the
      // incumbent can wake it up while the installed repair is waiting.
      const stillOnPriorWorker = repairedWorkerSha256 && worker === previousActive;
      const version = worker?.state === 'activated' && !stillOnPriorWorker ?
        await readVersion(worker) : undefined;
      if (diagnostics.candidates.some(candidate => candidate.version === expected && candidate.states.includes('redundant')))
        fail('The repaired staged worker became redundant');
      const request = diagnostics.updates.at(-1);
      if (request?.state === 'rejected') fail('The repaired staged worker update request failed');
      if (version === expected && serviceWorker.controller === worker && remaining() > 0) return diagnostics;
      if (request?.state === 'resolved' && diagnostics.updates.length === 1 &&
          diagnostics.candidates.every(candidate => candidate.states.at(-1) === 'redundant') &&
          registration.active === previousActive && !registration.installing && !registration.waiting && remaining() > 0) {
        // An update can settle without a candidate after an offline navigation
        // reused a browser update job. Give one fresh check the same deadline.
        requestUpdate();
      }
      await new Promise(resolve => platform.setTimeout(resolve, Math.min(300, remaining())));
    }
    fail('Controlling staged worker did not report ' + expected);
  } finally {
    listeners.abort();
  }
}
