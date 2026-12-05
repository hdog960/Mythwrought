import { mountAdventureJournal } from './adventure-interface.mjs';

const journals = new WeakMap();

function createJournal({ root, pauseWorld, resumeWorld }) {
  const document = root.ownerDocument;
  const quests = new Map();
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
  document.body.append(dialog);
  let panel = null, feedback = null, beginButtons = [];

  function readJournal(filter) {
    const rows = [];
    for (const { owner } of quests.values()) {
      const result = owner.readJournal(filter);
      if (!result?.ok || !Array.isArray(result.rows)) return { ok: false };
      rows.push(...result.rows);
    }
    return { ok: true, rows };
  }

  function close() {
    if (!dialog.open) return;
    panel?.dispose();
    panel = null;
    dialog.close();
    resumeWorld();
  }
  dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });

  function refresh() {
    const label = quests.size === 1 ? quests.values().next().value.questName : 'Adventure Journal';
    dialog.setAttribute('aria-label', label);
    if (!dialog.open) return;
    panel.refresh();
    for (const begin of beginButtons) begin.remove();
    beginButtons = [];
    for (const { owner, questName } of quests.values()) {
      const begin = document.createElement('button');
      begin.type = 'button';
      begin.textContent = 'Begin ' + questName;
      begin.hidden = owner.status() !== 'available';
      begin.addEventListener('click', async () => {
        begin.disabled = true;
        const message = feedback;
        try {
          if (!await owner.accept()) throw Error('Acceptance failed');
          begin.hidden = true;
          if (dialog.open && feedback === message) refresh();
        } catch { message.textContent = questName + ' could not be started.'; }
        finally { begin.disabled = false; }
      });
      beginButtons.push(begin);
      dialog.insertBefore(begin, feedback);
    }
  }

  button.addEventListener('click', () => {
    if (dialog.open || !pauseWorld()) return;
    dialog.replaceChildren();
    dialog.showModal();
    feedback = document.createElement('p');
    feedback.setAttribute('role', 'status');
    panel = mountAdventureJournal(dialog, { readJournal, onClose: close,
      onTrack: ({ questId }) => { feedback.textContent = quests.get(questId)?.trackingHint ?? ''; } });
    dialog.append(feedback);
    refresh();
  });

  return entry => {
    const { questId } = entry;
    if (quests.has(questId)) throw Error('Adventure quest already mounted');
    quests.set(questId, entry);
    refresh();
    return { close, dispose() {
      if (quests.get(questId) !== entry) return;
      quests.delete(questId);
      if (quests.size) { refresh(); return; }
      close();
      button.remove();
      dialog.remove();
      style.remove();
      journals.delete(root);
    } };
  };
}

export function mountCandidateAdventureJournal({ root, pauseWorld, resumeWorld, ...entry }) {
  if (!journals.has(root)) journals.set(root, createJournal({ root, pauseWorld, resumeWorld }));
  return journals.get(root)(entry);
}

export function mountFirstDescentJournal({ owner, notify, ...options }) {
  const journal = mountCandidateAdventureJournal({ ...options, owner,
    questId: 'discovery:quest:first-descent', questName: 'First Descent', trackingHint: 'Follow a natural passage beneath the surface.' });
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
