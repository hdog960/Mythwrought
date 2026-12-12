const release = document.documentElement.dataset.mwRelease;
const status = document.getElementById('recoveryStatus');
const retry = document.getElementById('retryRecovery');
const openGame = document.getElementById('openGame');
const game = new URL('./', location.href);

function workerRelease(worker) {
  if (worker?.state !== 'activated') return Promise.resolve(null);
  return new Promise(resolve => {
    const { port1, port2 } = new MessageChannel();
    const finish = result => {
      clearTimeout(timeout);
      port1.close();
      resolve(result);
    };
    const timeout = setTimeout(() => finish(null), 350);
    port1.onmessage = event => finish(event.data);
    try { worker.postMessage('mythwrought-worker-release', [port2]); }
    catch { finish(null); }
  });
}

async function repair() {
  retry.hidden = true;
  openGame.hidden = true;
  status.textContent = 'Checking the installed game. Your saves stay on this device.';
  try {
    const registration = await navigator.serviceWorker?.getRegistration(game.href);
    if (!registration) {
      status.textContent = 'Mythwrought is ready to open here. If you have a Home Screen icon, try reopening it online.';
      openGame.hidden = false;
      return;
    }
    const current = async () => await workerRelease(navigator.serviceWorker.controller) === release;
    if (!await current()) {
      await registration.update();
      const deadline = Date.now() + 90000;
      while (!await current()) {
        if (Date.now() >= deadline) throw Error('The update has not finished');
        await new Promise(resolve => setTimeout(resolve, 400));
      }
    }
    status.textContent = 'The game is repaired. Open Mythwrought to return to your saves.';
    openGame.hidden = false;
  } catch {
    status.textContent = 'The repair could not finish. Stay online and signed in on this site, then try again.';
    retry.hidden = false;
  }
}

retry.addEventListener('click', repair);
void repair();
