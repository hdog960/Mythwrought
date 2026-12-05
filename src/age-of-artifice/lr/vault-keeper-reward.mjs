// Signed Alpha candidate reward for the original Vault Keeper claim site.
export const vaultKeeperReward = Object.freeze({
  schemaVersion: 1,
  authority: 'isolated-candidate',
  id: 'artifice:loot:vault-keeper',
  sourceRef: 'fd:miniboss:vault-keeper',
  rolls: 1,
  entries: Object.freeze([
    Object.freeze({ itemId: 'artifice:equipment:flint-dirk', weight: 1, min: 1, max: 1 }),
  ]),
});
