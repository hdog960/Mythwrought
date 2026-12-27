# Review the q1189 lumberyard evidence

Use a clean development checkout at `0152ac06de78999c377b9f9a6475b3424453b458`. Set `GAME` to that checkout and `SITE` to the extracted directory containing `report.json`, `root-go.json` and its companions. From the directory containing this guide, run the following commands with Node 24.

```sh
node yd1189-verify.mjs "$GAME" "$SITE"
node yd1189-verify.mjs "$GAME" --print-extension | sha256sum
git -C "$GAME" status --short
```

The verifier reads local files and writes JSON to stdout. It never opens a browser, starts the game or edits a save. A nonzero exit indicates a failed check. The second command should print `450f02f4af316d0bc51b5186527667704771945d341823d968350d759991af00`.

**Review only. Leave the checkout unchanged.** The supplied `yd1189-three-trades.patch` shows the two assertion changes executed in memory. The unmodified #618 lumberyard verifier requires exactly a buy and a sale with a final wallet of 960. The adapter first requires that verifier to reject the complete three-action ledger at the paid outcomes assertion. It then checks the full ledger with the additional purchase and its balances, retaining the stock native, workday, custody and screenshot checks. No receipt is pruned or rewritten.

The separate replay uses #618 settlement, reservation, inventory and restock code. These two yards supply eight lots in total. The shelf must reach eight before the last purchase. Buying at 120, selling at 80 and buying again at 120 leaves seven slats on the shelf, one with the player, 840 player coins and 1160 merchant coins. A ninth cycle adds zero under the current stock rule. The ninth-cycle quantity is a policy calculation.

The signed road has two pavers in Forest and five in Desert. The 56 or 78 owner columns include access. Root supplied the reservation and self-review digests in `root-go.json`. The live owner records remain with Root for independent verification. Review the guard, browser history and images alongside these checks. This evidence carries no admission or pool credit.
