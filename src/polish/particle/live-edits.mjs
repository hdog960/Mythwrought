import { createMaterialResolver } from '../sound/bank.mjs';
import { createParticleObservations } from './observations.mjs';
import { createParticlePool } from './pool.mjs';
import { createParticleRenderer } from './renderer.mjs';

export function mountWorldEditParticles({ gl, control, mediaQuery, blockNames }) {
  const pool = createParticlePool();
  const renderer = createParticleRenderer(gl, pool);
  const materialForBlock = createMaterialResolver(blockNames);
  const observations = createParticleObservations({ pool, materialForBlock });
  let eventId = 0;

  const enabled = () => control.checked && !control.disabled && mediaQuery?.matches !== true;

  function configure() {
    pool.configure({ enabled: control.checked && !control.disabled, reducedMotion: mediaQuery?.matches === true });
  }

  function pause() {
    observations.begin({ active: false });
  }

  configure();
  control.addEventListener('change', configure);
  mediaQuery?.addEventListener?.('change', configure);

  return Object.freeze({
    begin(epoch, active, dt) {
      if (observations.begin({ epoch, active, dt })) pool.step(dt);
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
