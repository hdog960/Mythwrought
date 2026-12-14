import {BLOCK, raycast} from '../../src/voxel.mjs';
import {clampLook} from '../../src/camera.mjs';
import {openCheckpointStore} from '../../src/duplicative-rpg/checkpoint-store.mjs';
import {createMotionDriver, planCanonicalSpawn, PLAYER_STEP} from '../../src/duplicative-rpg/driver.mjs';
import {TemporalMinimap} from '../../src/duplicative-rpg/minimap.mjs';
import {projectBaseVoxel, projectReceipts} from '../../src/duplicative-rpg/projection.mjs';
import {DuplicativeSession, TICKS_PER_SECOND} from '../../src/duplicative-rpg/session.mjs';
import {openCanonicalOverworld, CURRENT_GENERATOR} from '../../src/duplicative-rpg/voxel-adapter.mjs';
import {createRenderer} from './renderer.mjs';

const $ = id => document.getElementById(id);
const manual = new URLSearchParams(location.search).has('manual');
const status = value => { $('status').textContent = value; };
const slot = 'seed-179';
const name = 'mythwrought-duplicative-qualification-v1';
const renderer = createRenderer($('terrain'));
const map = new TemporalMinimap($('map'));
const original = {seed:179,generator:CURRENT_GENERATOR,dimension:'overworld',startTime:720000000};
const ports = {
  openSource: openCanonicalOverworld,
  openProjection({terrain}) {
    const output = renderer.projection();
    return projectReceipts({columns:output.columns,voxel:projectBaseVoxel(terrain,{changed:output.changed})});
  }
};
const store = await openCheckpointStore(indexedDB,name);
const stored = await store.load(slot);
let revision = stored?.revision ?? 0;
if (!stored) original.spawn = planCanonicalSpawn(openCanonicalOverworld(original));
const session = stored ? DuplicativeSession.restore(stored,ports) : new DuplicativeSession(original,ports);
const driver = createMotionDriver(session, stored?.runtime ?? {});
const keys = new Set();
let hold = false, dragging = false, zoom = 1, drawInfo;
let aim = {...session.player.pose};
let pending = false, mapAt = -Infinity;

function paint(now = performance.now(), force = false) {
  drawInfo = renderer.draw(session);
  if (force || now-mapAt >= 100) {
    map.paint(session,{scale:zoom});
    mapAt = now;
    const s = session.statistics();
    $('stats').textContent = 'Lifetime ' + s.lifetime + ' · ' + s.activeHistoricalLives +
      ' active past lives · ' + s.materializedColumns + ' materialized columns · ' +
      Math.floor(s.currentTime/TICKS_PER_SECOND) + 's';
  }
  return drawInfo;
}
function step(input) { return driver.step({...aim,...input}); }
function mine() {
  const {x,y,z} = session.player.pose, view = session.view();
  const result = raycast(view,[x,y+1.55,z],[0,-1,0],6);
  if (!result) { status('No block in reach'); return null; }
  const cell = result.hit, before = view.get(...cell);
  const inventory = session.actorState(session.player.id).inventory;
  const slot = 'block:' + before, count = (inventory.get(slot)?.count ?? 0) + 1;
  session.action(session.clock,{domain:'gather',operation:'base-voxel',
    inventory:[[slot,{item:before,count}]],outcome:{cell,before,after:BLOCK.AIR}});
  status('Acquired block ' + before);
  paint(performance.now(),true);
  return {cell,before,slot};
}
function reset() {
  session.die(session.clock,'test reset');
  driver.sync();
  aim = {...session.player.pose};
  status('Lifetime ' + session.player.id + ' started');
  paint(performance.now(),true);
}
async function save() {
  if (pending) return revision;
  pending = true;
  try {
    revision = await store.commit(slot,session,revision,{runtime:driver.movementState()});
    status('Saved revision ' + revision);
    return revision;
  } finally { pending = false; }
}

$('walk').onpointerdown = event => { $('walk').setPointerCapture(event.pointerId); hold = true; };
$('walk').onlostpointercapture = () => { hold = false; };
$('mine').onclick = mine;
$('die').onclick = reset;
$('save').onclick = () => save().catch(error => status(error.message));
$('zoom').onclick = () => { zoom = zoom===16 ? 1 : zoom*2; paint(performance.now(),true); };
window.addEventListener('keydown',event => {
  if (['KeyW','KeyA','KeyS','KeyD','Space'].includes(event.code)) {event.preventDefault();keys.add(event.code);}
});
window.addEventListener('keyup',event => keys.delete(event.code));
window.addEventListener('blur',() => { keys.clear();hold=false;dragging=false; });
$('terrain').onpointerdown = event => { $('terrain').setPointerCapture(event.pointerId); dragging = true; };
$('terrain').onlostpointercapture = () => { dragging = false; };
$('terrain').onpointermove = event => {
  if (dragging) aim = clampLook(aim.yaw,aim.pitch,event.movementX,event.movementY);
};
if (manual) {
  globalThis.temporalFixture = {
    async save() { return save(); },
    walk(steps,input={forward:1}) {
      for (let i=0;i<steps;i++) step(input);
      return paint(performance.now(),true);
    },
    advance(tick) { session.advanceTo(tick); return paint(performance.now(),true); },
    mine, reset,
    report() {
      const {dimension,pose} = session.player;
      return {stats:session.statistics(),dimension,pose,revision,drawInfo,clock:session.clock};
    },
    coverage(x,z,scale=1) { return session.mapCoverage(session.player.dimension,x,z,scale); },
    block(cell) { return session.view().get(...cell); },
    state(id) {
      const s = session.actorState(id);
      return s ? {...s,inventory:Object.fromEntries(s.inventory),equipment:Object.fromEntries(s.equipment)} : null;
    },
    async previous() {
      const head = await store.load(slot,{previous:true});
      return head ? {revision:head.revision, lives:head.state.lives} : null;
    },
    async stale() { return store.commit(slot,session,revision-1); }
  };
} else {
  let last = performance.now(), accumulator = 0;
  const frame = now => {
    accumulator = Math.min(accumulator + (now-last)*1000, 75000);
    last = now;
    while (!pending && accumulator>=PLAYER_STEP) {
      const input = {forward:Number(hold||keys.has('KeyW'))-Number(keys.has('KeyS')),
        strafe:Number(keys.has('KeyD'))-Number(keys.has('KeyA')),jump:keys.has('Space')};
      if (!step(input)) break;
      accumulator -= PLAYER_STEP;
    }
    paint(now);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
paint(performance.now(),true);
status(stored ? 'Restored revision ' + revision : 'Ready');
