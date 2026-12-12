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
  let panel = null, feedback = null, actionButtons = [];

  function readJournal(filter) {
    const rows = [];
    for (const { owner } of quests.values()) {
      if (!owner) continue;
      const result = owner.readJournal(filter);
      if (!result?.ok || !Array.isArray(result.rows)) return { ok: false };
      rows.push(...result.rows);
    }
    return { ok: true, rows };
  }

  function readLore() {
    const books = new Map();
    for (const quest of quests.values()) {
      const lore = quest.readLore?.();
      for (const book of Array.isArray(lore) ? lore : [lore]) {
        if (book?.entries?.length && !books.has(book.name)) books.set(book.name, book);
      }
    }
    return [...books.values()];
  }

  function readAchievements() {
    for (const quest of quests.values()) {
      const awards = quest.readAchievements?.();
      if (awards?.length) return awards;
    }
    return [];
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
    const visible = [...quests.values()].filter(({ owner }) => owner && owner.status() !== 'locked');
    const label = visible.length === 1 ? visible[0].questName : 'Adventure Journal';
    dialog.setAttribute('aria-label', label);
    if (!dialog.open) return;
    panel.refresh();
    for (const action of actionButtons) action.remove();
    actionButtons = [];
    for (const { owner, questName } of visible) {
      const status = owner.status();
      const complete = status === 'ready' && typeof owner.complete === 'function';
      if (!complete && status !== 'available') continue;
      const action = document.createElement('button');
      action.type = 'button';
      action.textContent = (complete ? 'Complete ' : 'Begin ') + questName;
      action.addEventListener('click', async () => {
        action.disabled = true;
        const message = feedback;
        try {
          const accepted = complete ? await owner.complete() : await owner.accept();
          if (!accepted) throw Error('Quest action failed');
          if (dialog.open && feedback === message) refresh();
        } catch { message.textContent = questName + (complete ? ' could not be completed.' : ' could not be started.'); }
        finally { action.disabled = false; }
      });
      actionButtons.push(action);
      dialog.insertBefore(action, feedback);
    }
  }

  button.addEventListener('click', () => {
    if (dialog.open || !pauseWorld()) return;
    dialog.replaceChildren();
    dialog.showModal();
    feedback = document.createElement('p');
    feedback.setAttribute('role', 'status');
    panel = mountAdventureJournal(dialog, { readJournal, readLore, readAchievements, onClose: close, onTrack: ({ questId }) => {
      const quest = quests.get(questId);
      if (!quest?.trackLandmark?.(close) && dialog.open) feedback.textContent = quest?.trackingHint ?? '';
    } });
    dialog.append(feedback);
    refresh();
  });

  return entry => {
    const { questId } = entry;
    if (quests.has(questId)) throw Error('Adventure quest already mounted');
    quests.set(questId, entry);
    refresh();
    return { close, refresh, dispose() {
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

export function mountFrontierAchievementJournal(options) {
  return mountCandidateAdventureJournal({ ...options, questId: 'frontier-achievements' });
}

export function mountFirstDescentJournal({ owner, notify, ...options }) {
  const journal = mountCandidateAdventureJournal({ ...options, owner,
    questId: 'discovery:quest:first-descent', questName: 'First Descent', trackingHint: 'Follow a natural passage beneath the surface.' });
  const survey = owner.caveSurveyor ? mountCandidateAdventureJournal({ ...options, owner: owner.caveSurveyor,
    questId: 'discovery:quest:cave-surveyor', questName: 'Cave Surveyor', trackingHint: 'Find three distinct natural caves.' }) : null;
  return {
    advance() {
      void owner.recordPassage().then(message => {
        if (message) notify(message);
      }).catch(() => {});
    },
    close: journal.close,
    dispose() {
      survey?.dispose();
      journal.dispose();
      owner.dispose();
    },
  };
}
