/** Re-press held stock input after Willowfield's verified same-world save releases it. */
export function observeCloudwellSettlementInput({ seed, site, name }) {
  const canvas = document.querySelector('#scene');
  const game = window.__mythwroughtTest;
  const transitions = [];
  let held = false, pending = null;
  function input(event) {
    if (event.code !== 'KeyW') return;
    held = event.type === 'keydown';
    if (pending) pending.rearm = false;
  }
  document.addEventListener('keydown', input, true);
  document.addEventListener('keyup', input, true);

  const observer = new MutationObserver(() => {
    const { ordinaryVillagePhase: phase, mobWriter } = canvas.dataset;
    if (phase === 'building') {
      pending ??= { pose: game.m5ObservedPose(), rearm: held, transition: null };
      return;
    }
    if (phase !== 'placed') {
      pending = null;
      return;
    }
    if (!pending) return;
    if (!pending.transition) {
      if (document.querySelector('#status')?.textContent !== name + ' nearby') {
        pending = null;
        return;
      }
      const before = pending.pose, after = game.m5ObservedPose();
      const posePreserved = before.seed === seed && after.seed === seed && before.onGround && after.onGround &&
        !before.creative && !after.creative && ['x', 'feet', 'z'].every(axis => before[axis] === after[axis]);
      pending.transition = { site, name, before, after, posePreserved, writerReady: false, rearmed: false };
      transitions.push(pending.transition);
      if (!posePreserved) {
        pending = null;
        return;
      }
    }
    if (mobWriter !== 'active' || game.ordinarySettlementStatus().saveLease !== true) return;
    const acceptance = game.ordinaryVillageAcceptance(site);
    if (acceptance?.site?.site !== site || acceptance.name !== name || acceptance.phase !== 'placed') return;
    const { transition, rearm } = pending;
    pending = null;
    transition.writerReady = true;
    if (!rearm || !held) return;
    for (const type of ['keyup', 'keydown'])
      document.dispatchEvent(new KeyboardEvent(type, { key: 'w', code: 'KeyW', bubbles: true }));
    transition.rearmed = true;
  });
  observer.observe(canvas, { attributes: true, attributeFilter: ['data-ordinary-village-phase', 'data-mob-writer'] });
  return {
    transitions,
    close() {
      observer.disconnect();
      document.removeEventListener('keydown', input, true);
      document.removeEventListener('keyup', input, true);
    },
  };
}
