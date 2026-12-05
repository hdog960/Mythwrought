import { mountAdventureJournal } from './adventure-interface.mjs';

export function mountCandidateAdventureJournal({ root, owner, pauseWorld, resumeWorld, questName, trackingHint }) {
  const document = root.ownerDocument;
  const style = document.createElement('link');
  style.rel = 'stylesheet';
  style.href = new URL('./adventure-journal.css', import.meta.url).href;
  document.head.append(style);
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = 'Adventure Journal';
  button.className = 'adventure-fixture-entry';
  root.append(button);
  const dialog = document.createElement('dialog');
  dialog.className = 'adventure-fixture-dialog';
  dialog.setAttribute('aria-label', questName);
  document.body.append(dialog);
  let panel = null;

  function close() {
    if (!dialog.open) return;
    panel?.dispose();
    panel = null;
    dialog.close();
    resumeWorld();
  }
  dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });

  button.addEventListener('click', () => {
    if (dialog.open || !pauseWorld()) return;
    dialog.replaceChildren();
    dialog.showModal();
    const feedback = document.createElement('p');
    feedback.setAttribute('role', 'status');
    panel = mountAdventureJournal(dialog, { readJournal: owner.readJournal, onClose: close,
      onTrack: () => { feedback.textContent = trackingHint; } });
    const begin = document.createElement('button');
    begin.type = 'button';
    begin.textContent = 'Begin ' + questName;
    begin.hidden = owner.status() !== 'available';
    begin.addEventListener('click', async () => {
      begin.disabled = true;
      try {
        if (!await owner.accept()) throw Error('Acceptance failed');
        begin.hidden = true;
        panel?.refresh();
      } catch { feedback.textContent = questName + ' could not be started.'; }
      finally { begin.disabled = false; }
    });
    dialog.append(begin, feedback);
  });

  return {
    close,
    dispose() {
      close();
      button.remove();
      dialog.remove();
      style.remove();
    },
  };
}

export function mountFirstDescentJournal({ owner, notify, ...options }) {
  const journal = mountCandidateAdventureJournal({ ...options, owner,
    questName: 'First Descent', trackingHint: 'Follow a natural passage beneath the surface.' });
  return {
    advance() {
      void owner.recordPassage().then(accepted => {
        if (accepted) notify('First Descent objective recorded');
      }).catch(() => {});
    },
    close: journal.close,
    dispose() {
      journal.dispose();
      owner.dispose();
    },
  };
}
