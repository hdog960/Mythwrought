import {needlewatchWardenIdentity} from '../age-of-integration/needlewatch-live-encounter.mjs';
import {needlewatchWardenId, needlewatchWardenReward} from '../veilreach-expansion/needlewatch-warden.mjs';
import {NEEDLEWALK_VAULT_LAYOUT_VERSION} from '../veilreach-expansion/needlewalk-vault.mjs';
import {BLOCK} from '../voxel.mjs';

export const needlewalkRegisterLedger = 'gi2:' + NEEDLEWALK_VAULT_LAYOUT_VERSION;
export const needlewalkRegisterOperation = 'needlewalk-register-outcome';
export const needlewalkRegisterActor = 'player:forgotten-depths';
export const needlewalkRevealSource = 'dungeon:concealed-door:reveal';
export const needlewalkRevealKind = 'dungeon-concealed-door-revealed';
export const needlewalkPanelId = 'concealed-stone';
const needlewatchWardenSource = 'artifice:loot:needlewatch-warden';

const acceptedKinds = new Map([
  ['adventure:inscription:needlewatch-relay', ['needlewatch-inscription-read']],
  ['dungeon:puzzle:interact', ['dungeon-puzzle-progress', 'dungeon-puzzle-solved']],
  ['dungeon:puzzle:inspect', ['dungeon-puzzle-inspected-verified']],
  [needlewalkRevealSource, [needlewalkRevealKind]],
  ['artifice:loot:dungeon-site', ['dungeon-reward-taken']],
  ['dungeon:reward:inspect', ['dungeon-reward-inspected-verified']],
  [needlewatchWardenSource, ['needlewatch-warden-defeated']],
]);

export function acceptsNeedlewalkRegisterReceipt(receipt, vault) {
  const proof = receipt.provenance;
  return receipt.operation === needlewalkRegisterOperation && vault?.sourceVersion === NEEDLEWALK_VAULT_LAYOUT_VERSION &&
    proof?.ledger === needlewalkRegisterLedger && proof.actor === needlewalkRegisterActor &&
    proof.sourceRevision === vault.sourceVersion && acceptedKinds.get(proof.source)?.includes(receipt.outcome?.kind) === true &&
    (proof.source !== needlewalkRevealSource || proof.claim === needlewalkPanelId && proof.attempt === needlewalkPanelId);
}

const wardenVictory = Object.freeze({boss: needlewatchWardenId, success: true});

// Keep the original Register outcome bytes readable by earlier builds. A
// verified outcome supplies the statistic during play and archive restore.
export function needlewatchWardenVictory(receipt, vault, seed) {
  const proof = receipt.provenance;
  if (receipt.domain !== 'explore' || proof?.source !== needlewatchWardenSource ||
      !acceptsNeedlewalkRegisterReceipt(receipt, vault)) return undefined;
  const claim = vault.id + ':' + needlewatchWardenId;
  const {defeated, awards} = receipt.outcome;
  const [slot] = receipt.inventory;
  if (proof.claim === claim && proof.attempt === claim &&
      defeated === needlewatchWardenIdentity(vault.sourceVersion, seed) &&
      Array.isArray(awards) && awards.length === 1 &&
      awards[0]?.itemId === needlewatchWardenReward && awards[0].quantity === 1 &&
      receipt.inventory.length === 1 && slot?.[0] === needlewatchWardenReward && slot[1]?.count === 1) return wardenVictory;
}

export function projectNeedlewalkPanel({outcome, world, terrain, dimension, changed}) {
  const base = world.base ?? world;
  const vault = base.celestialFrontierNeedlewalkVault;
  const original = vault?.hiddenPanel;
  if (outcome?.kind !== needlewalkRevealKind || outcome.edgeId !== needlewalkPanelId ||
      outcome.layoutDigest !== vault?.sourceVersion || original?.length !== 9 ||
      !Array.isArray(outcome.remove) || outcome.remove.length !== original.length ||
      !original.every((cell, index) => Array.isArray(outcome.remove[index]) && outcome.remove[index].length === 3 &&
        cell.every((coordinate, axis) => coordinate === outcome.remove[index][axis]))) return false;

  const cells = original.map(cell => ({cell, from: base.naturalAndLandmarkBlock(...cell), current: terrain.get(dimension, ...cell)}));
  if (cells.some(({cell: [x, , z], from}) => !terrain.has(dimension, x, z) || from === BLOCK.AIR)) return false;
  if (cells.every(({current, from}) => current === from)) {
    const written = [];
    try {
      for (const {cell, from} of cells) {
        if (!terrain.set(dimension, ...cell, BLOCK.AIR)) throw Error('The authored Needlewalk panel could not be opened');
        written.push({cell, from});
      }
    } catch (error) {
      for (const {cell, from} of written.reverse()) {
        if (!terrain.set(dimension, ...cell, from)) throw Error('The authored Needlewalk panel could not be restored', {cause: error});
      }
      throw error;
    }
  } else if (!cells.every(({current}) => current === BLOCK.AIR)) return false;
  // A retry can find the entire panel already opened after a callback or
  // checkpoint failure. Notify the same exact columns before acknowledging.
  for (const cell of original) changed(dimension, cell);
  return true;
}
