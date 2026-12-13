export async function fightStockDungeonBoss(page, { name, phases, walkToStrike }) {
  const admission = await page.waitForFunction(() => {
    const current = window.__mythwroughtTest.forgottenDepthsLiveEncounter(true);
    return current?.visible && current.actor?.health === 74 ? current : null;
  }, null, { timeout: 80000 }).then(handle => handle.jsonValue());
  const warningOf = ability => page.waitForFunction(ability => {
    const current = window.__mythwroughtTest.forgottenDepthsLiveEncounter(true);
    const vertices = Number(document.querySelector('#scene').dataset.dungeonBossVertices);
    return current?.battle?.ability === ability && current.battle.mode === 'warning' && vertices > 0 ?
      { ...current.battle, vertices } : null;
  }, ability, { timeout: 60000 }).then(handle => handle.jsonValue());
  const warnings = [await warningOf(phases[0])];
  await walkToStrike();
  const hits = [];
  for (const remaining of [66, 58, 50, 42, 34, 26, 18, 10, 2, 0]) {
    await page.evaluate(() => {
      const game = window.__mythwroughtTest;
      const { position: [x, y, z], height } = game.forgottenDepthsLiveEncounter(true).actor;
      game.aimAtStagedPoint(x, y + height * .58, z);
    });
    await page.locator('#dig').tap();
    const status = 'Hit ' + name + ' · ' + (remaining ? remaining + ' health' : 'downed');
    await page.getByText(status, { exact: true }).waitFor({ timeout: 35000 });
    hits.push(remaining);
    if (remaining === 42) warnings.push(await warningOf(phases[1]));
    if (remaining === 18) warnings.push(await warningOf(phases[2]));
  }
  return { id: admission.id, encounterId: admission.encounterId, hits, warnings };
}
