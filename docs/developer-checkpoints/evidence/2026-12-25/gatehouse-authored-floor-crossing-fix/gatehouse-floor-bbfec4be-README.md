# Forest small gatehouse: "open leaf blocks its authored crossing" was a false positive (fix on bbfec4be)

## Cause (tools/civilization/original-module-placement.mjs, gateway crossing)
The crossing check built player positions as origin + y - 0.5 for every gatehouse ("public threshold and gateway
floor are authored half slabs"). That is true for the Snow small gatehouse (gateway floor pack1:007, collision top 0.5)
and the other half-slab sources, but the exact Forest source r3:gatehouse:enchanted-forest:small:1 @ 17049b05 authors
its gateway floor as pack2:013, a full block (collision [0,0,0,1,1,1]) under every gate lane (x 33..36, y 1) from
z 0 to 34. Feet at y - 0.5 sat inside that block, so the stock check (!collides && grounded) failed for every lane
offset and the fitter returned null. Gate geometry itself is fine: the south gate [33,2,34] is 4 wide by 4 high
(16 pack2:020 panels) on its authored floor; the open leaf was never the obstacle.

## Fix (1 file, +5/-3; commit ae499680)
Feet are found on the mounted world the same way the stock gatehouse guard receiver already does
(original-gatehouse-guard.mjs:132): y, then y - 0.5, whichever is clear and grounded. Half-slab gateways resolve to
y - 0.5 exactly as before. Original dimensions, threshold cells, the gate cells, the open-leaf collision, the
closed-gate path and the guard receiver are untouched; the stock collision check still decides every point.

## Rerun of the one known lot (stock tool, unmodified otherwise)
1417612859 [-15,3], terrain center -11264,2688, --village-module-probe --turn=0 --terrain-reach=70.
- Before (native-before.json): pose [-11295,11,2671] turn 0 refused "Original Gatehouse open leaf blocks its authored crossing".
- After (native-after.json): the crossing passes and the same pose reaches the next stage, which refuses for a site
  reason: gatehouse-street-network-no-connection (reserved-or-no-bearing 1). So this lot gives no pair; I did not
  try other lots.

## Checks
- Existing gatehouse tests (forest, mountain, snow, original, hill lanes): 26/27 pass. The one failure ("the exact
  original is the uncataloged Alpha Snow small gatehouse") fails identically without this change (Snow is now cataloged).
- Not done: an installed open/closed gate run (no browser here); a Forest Village pair (needs a lot whose street
  network connects).
