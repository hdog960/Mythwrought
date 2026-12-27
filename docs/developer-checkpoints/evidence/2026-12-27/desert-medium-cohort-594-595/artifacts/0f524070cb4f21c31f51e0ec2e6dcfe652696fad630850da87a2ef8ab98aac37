import { CUE_NAMES } from '../ambience/cues.mjs';
import { createAmbience, ENVIRONMENTS } from '../ambience/loops.mjs';
import { createMaterialResolver } from './bank.mjs';
import { createSoundBus } from './bus.mjs';
import { createSoundEvent, soundFromEdit } from './events.mjs';
import { createOneShotMixer } from './mixer.mjs';

export function mountWorldEditSound({ gestureTarget, control, ambienceControl, createContext, canUnlock, blockNames }) {
  const materialForBlock = createMaterialResolver(blockNames);
  let context, bus, mixer, attempted = false, disposed = false, nextEvent = 0;
  let ambience;
  let walked = 0;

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
    if (!control.checked) resetWalking();
    try { bus?.setRoute('sfx', { muted: !control.checked }); }
    catch { disableAudio(); }
  }

  function effectsActive() {
    return Boolean(mixer && bus.active() && control.checked);
  }

  function resetWalking() {
    walked = 0;
  }

  function playEvent(event, listener) {
    try { if (event) mixer.play(event, listener); }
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
        bus.subscribe(active => { if (!active) resetWalking(); });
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
      if (!effectsActive()) return;
      const event = soundFromEdit({ id: 'world-edit:' + ++nextEvent, result, materialForBlock });
      playEvent(event, listener);
    },
    effectsActive,
    resetWalking,
    walk(distance, player, block, listener) {
      if (!effectsActive() || !Number.isFinite(distance) || distance < .002) return;
      walked += distance;
      if (walked < .82) return;
      walked %= .82;
      const at = [player.x, player.feet, player.z], material = materialForBlock(block);
      const event = createSoundEvent({ id: 'world-step:' + ++nextEvent, kind: 'footstep',
        at, material, confirmed: true });
      playEvent(event, listener);
    },
    ambienceActive() {
      return Boolean(ambience && ambienceControl.checked && bus.active());
    },
    observeEnvironment(observation, dt) {
      ambience?.update(observation, dt);
    },
    suspend() {
      resetWalking();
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
