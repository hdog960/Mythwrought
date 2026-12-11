import { CUE_NAMES } from '../ambience/cues.mjs';
import { createAmbience, ENVIRONMENTS } from '../ambience/loops.mjs';
import { createMaterialResolver } from './bank.mjs';
import { createSoundBus } from './bus.mjs';
import { soundFromEdit } from './events.mjs';
import { createOneShotMixer } from './mixer.mjs';

export function mountWorldEditSound({ gestureTarget, control, ambienceControl, createContext, canUnlock, blockNames }) {
  const materialForBlock = createMaterialResolver(blockNames);
  let context, bus, mixer, attempted = false, disposed = false, nextEvent = 0;
  let ambience;

  function retireAmbience() {
    try { ambience?.dispose(); } catch {}
    ambience = undefined;
  }

  function retireAudio() {
    retireAmbience();
    try { mixer?.dispose(); } catch {}
    try { bus?.dispose(); } catch {}
    try { void context?.close().catch(() => {}); } catch {}
    context = bus = mixer = undefined;
  }

  function disableAudio() {
    retireAudio();
    control.disabled = true;
    ambienceControl.disabled = true;
  }

  function changeMuted() {
    try { bus?.setRoute('sfx', { muted: !control.checked }); }
    catch { disableAudio(); }
  }

  function changeAmbienceMuted() {
    try {
      bus?.setRoute('ambience', { muted: !ambienceControl.checked });
      if (!ambienceControl.checked) ambience?.clear();
    } catch {
      retireAmbience();
      ambienceControl.disabled = true;
    }
  }

  function unlock(event) {
    if (disposed || event.isTrusted !== true || !canUnlock() ||
        !(control.checked && !control.disabled || ambienceControl.checked && !ambienceControl.disabled)) return;
    if (!attempted) {
      attempted = true;
      try {
        context = createContext();
        bus = createSoundBus({ context });
        mixer = createOneShotMixer({ context, bus });
      } catch {
        disableAudio();
      }
      if (bus) {
        changeMuted();
        try {
          ambience = createAmbience({ context, bus });
          // Prepare the fixed loop and cue bank during the first trusted gesture.
          for (const kind of [...ENVIRONMENTS, ...CUE_NAMES]) {
            if (!ambience.prepare(kind)) throw Error('Ambience source unavailable');
          }
          changeAmbienceMuted();
        } catch {
          retireAmbience();
          ambienceControl.disabled = true;
        }
      }
    }
    if (bus) void bus.unlockFromGesture(true).catch(() => {});
  }

  gestureTarget.addEventListener('pointerdown', unlock, { capture: true, passive: true });
  gestureTarget.addEventListener('keydown', unlock, { capture: true });
  control.addEventListener('change', changeMuted);
  ambienceControl.addEventListener('change', changeAmbienceMuted);

  return Object.freeze({
    playPersistedEdit(result, listener) {
      if (!mixer || !bus.active() || !control.checked) return;
      const event = soundFromEdit({ id: 'world-edit:' + ++nextEvent, result, materialForBlock });
      try { if (event) mixer.play(event, listener); }
      catch { disableAudio(); }
    },
    ambienceActive() {
      return Boolean(ambience && ambienceControl.checked && bus.active());
    },
    observeEnvironment(observation, dt) {
      ambience?.update(observation, dt);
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
      ambienceControl.removeEventListener('change', changeAmbienceMuted);
      retireAudio();
    },
  });
}
