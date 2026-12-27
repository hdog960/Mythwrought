# Desert replacement lumberyard at Saltwick

r3:lumberyard:desert:medium:3 on q1189, development 0152ac06de78999c377b9f9a6475b3424453b458. This is one installed site pending Root review. No credit is claimed. The original q1182 prospect files are preserved unchanged. Root provided the current reservation and self-review pins in `root-go.json`.

## What to check

The signed pair has 5 pavers. The 78 owner columns also cover public access and worker movement. The visitor walked 53 stops from the road to the freight point. Camera setup used grounded test positions for the exterior, the start of the road and the cold counter. Service and walking used the stock game. No clock, worker, inventory, geometry, health or transaction changes were scripted.

The worker supplied 8 recorded deliveries through cycle eight. The paid sequence was buy 120, sell 80, buy 120. The shelf reached eight before the last purchase. The saved account has 840 player coins, 1160 merchant coins, seven slats on the shelf and one with the player. The worker continued after cold restore without another trade or Save. The #618 policy caps deliveries at cycle eight. The ninth-cycle supply check is a calculation from stock code.

The stock evidence reader expects two transactions. See `yd1189-VERIFY.md` for the detached three-trade check and the expected unmodified reader refusal. The review patch only shows the difference in evidence assertions. The game files and canonical checkout are unchanged. The private stage metadata binds two candidate sources and is marked pending. Placeholder review fields in that preboot metadata carry no approval.

## Independent review

Use Node 24 and set GAME to the pinned checkout. From the extracted directory run

```sh
sha256sum --check SHA256SUMS
node yd1189-verify.mjs "$GAME" .
node yd1189-custody.mjs "$GAME" .
```

The second script reads the closed Chromium History and Session bytes. Creation and modification times come from the original custody record because extraction changes file metadata. The full private profile stays in the workspace. No browser is needed to verify these files. The launch and stage scripts document the run only. Do not rerun them.

## Image review

* `front.png` — Both wings, the opening and upper supports are visible from the standing exterior view. A low dune covers part of the base. All eight frontage regions drew.
* `worker.png` — Visible close side view of the grounded worker beside the Ironbound Supply Crate. The Trade prompt is visible. The bottom of the figure is cropped.
* `warm-wide.png` — Full worker visible against the freight stack from the reserved retreat tile. The actor is at freight while the customer is away and cannot trade.
* `warm-counter.png` — The worker returned to the same freight station for the fifth delivery. The whole actor is visible from the retreat tile.
* `cold-worker.png` — Restored worker clearly visible at the matching freight crate in darker light. The Trade prompt is visible. The bottom of the figure is cropped.
* `cold-wide.png` — The full restored worker returned to freight and is clearly visible in front of the crate stack from the retreat tile.
