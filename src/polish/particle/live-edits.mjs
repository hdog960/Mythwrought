import { createMaterialResolver } from '../sound/bank.mjs';
import { observeNonblockCanopy } from './nonblock-canopy.mjs';
import { createParticleObservations } from './observations.mjs';
import { createParticlePool } from './pool.mjs';
import { createParticleRenderer } from './renderer.mjs';

export function mountWorldEditParticles({ gl, control, mediaQuery, blockNames }) {
  const pool = createParticlePool();
  const renderer = createParticleRenderer(gl, pool);
  const materialForBlock = createMaterialResolver(blockNames);
  const observations = createParticleObservations({ pool, materialForBlock });
  let eventId = 0;
  let currentWorld, canopyElapsed = 0, canopySerial = 0;

  const enabled = () => control.checked && !control.disabled && mediaQuery?.matches !== true;

  function configure() {
    pool.configure({ enabled: control.checked && !control.disabled, reducedMotion: mediaQuery?.matches === true });
  }

  function pause() {
    canopyElapsed = 0;
    observations.begin({ active: false });
  }

  configure();
  control.addEventListener('change', configure);
  mediaQuery?.addEventListener?.('change', configure);

  return Object.freeze({
    begin(epoch, active, dt) {
      if (epoch !== currentWorld) {
        currentWorld = epoch;
        canopyElapsed = 0;
        canopySerial = 0;
      }
      if (!observations.begin({ epoch, active, dt })) {
        canopyElapsed = 0;
        return;
      }
      pool.step(dt);
      if (enabled()) canopyElapsed = Math.min(1, canopyElapsed + dt);
    },
    persistedEdit(epoch, result) {
      if (enabled())
        observations.edit({ epoch, id: 'world-edit:' + ++eventId, result, persisted: true });
    },
    landing(epoch, player, result, block) {
      if (enabled())
        observations.landing({ epoch, id: 'world-land:' + ++eventId, player, result,
          mode: 'walking', material: materialForBlock(block), confirmed: true });
    },
    canopy(epoch, objects, eye, forward, pick, residentAt) {
      if (epoch !== currentWorld || canopyElapsed < 1 || !enabled()) return;
      canopyElapsed = 0;
      const point = observeNonblockCanopy({ objects, eye, forward, pick, residentAt, serial: canopySerial++ });
      if (point) observations.canopy({ epoch, eye, points: [point] });
    },
    draw(camera, width, height) {
      if (!pool.count()) return;
      try {
        renderer.draw({ ...camera, resolution: [width, height] });
      } catch {
        control.disabled = true;
        configure();
        try { renderer.dispose(); } catch {}
      }
    },
    pause,
    contextLost() {
      pause();
      renderer.contextLost();
    },
    dispose() {
      pause();
      control.removeEventListener('change', configure);
      mediaQuery?.removeEventListener?.('change', configure);
      renderer.dispose();
    },
  });
}
