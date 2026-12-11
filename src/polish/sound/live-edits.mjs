import { createMaterialResolver } from './bank.mjs';
import { createSoundBus } from './bus.mjs';
import { soundFromEdit } from './events.mjs';
import { createOneShotMixer } from './mixer.mjs';

export function mountWorldEditSound({ gestureTarget, control, createContext, canUnlock, blockNames }) {
  const materialForBlock = createMaterialResolver(blockNames);
  let context, bus, mixer, attempted = false, disposed = false, nextEvent = 0;

  function retireAudio() {
    try { mixer?.dispose(); } catch {}
    try { bus?.dispose(); } catch {}
    try { void context?.close().catch(() => {}); } catch {}
    context = bus = mixer = undefined;
  }

  function disableAudio() {
    retireAudio();
    control.disabled = true;
  }

  function changeMuted() {
    try { bus?.setRoute('sfx', { muted: !control.checked }); }
    catch { disableAudio(); }
  }

  function unlock(event) {
    if (disposed || event.isTrusted !== true || !canUnlock() || !control.checked) return;
    if (!attempted) {
      attempted = true;
      try {
        context = createContext();
        bus = createSoundBus({ context });
        mixer = createOneShotMixer({ context, bus });
      } catch {
        disableAudio();
      }
    }
    if (bus) void bus.unlockFromGesture(true).catch(() => {});
  }

  gestureTarget.addEventListener('pointerdown', unlock, { capture: true, passive: true });
  gestureTarget.addEventListener('keydown', unlock, { capture: true });
  control.addEventListener('change', changeMuted);

  return Object.freeze({
    playPersistedEdit(result, listener) {
      if (!mixer || !bus.active() || !control.checked) return;
      const event = soundFromEdit({ id: 'world-edit:' + ++nextEvent, result, materialForBlock });
      try { if (event) mixer.play(event, listener); }
      catch { disableAudio(); }
    },
    suspend() {
      if (bus) void bus.suspend().catch(() => {});
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      gestureTarget.removeEventListener('pointerdown', unlock, true);
      gestureTarget.removeEventListener('keydown', unlock, true);
      control.removeEventListener('change', changeMuted);
      retireAudio();
    },
  });
}
