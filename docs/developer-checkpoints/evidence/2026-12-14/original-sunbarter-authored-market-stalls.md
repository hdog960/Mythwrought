# Sunbarter Caravan Bazaar

The frozen original `r2:market-square:desert:large:03` at `13aaea4fa2acf070720c84cdbad9f95ea3ecc95bbdf93cfc126329a8179875e2` names its east and west fixtures in plain language. The earlier workday reached the Eastern shaded stalls in 910 and 908 movement ticks. The named-stall verifier found zero rows because its role pattern required `-trade-counter` and `-stock-display` suffixes. The exact original labels, room bounds and physical fixtures identify the two existing vendor bays.

| Original bay | Original counter | Mounted supply display visited | Grounded public stance | Grounded staff stance | Native movement ticks out and back |
| --- | --- | --- | --- | --- | --- |
| Western shaded stalls | `[12,2,18]` | `[6,2,22]` | `[12,2,19]` | `[12,2,17]` | 348 and 346 |
| Eastern shaded stalls | `[32,2,16]` | `[37,2,19]` | `[32,2,17]` | `[32,2,15]` | 412 and 412 |

Both staff use the original floor and separate public and staff stances. The existing collision, steering and source-placement owners checked the exact mounted Pack 5 fixture's anchor, material, variant and local turn. The second original eastern display at `[39,2,21]` verified as mounted and was another stock approach candidate. The east route used the first proved display. The rear loading and entry information counters retain their separate authored roles.

The bounded native test used the exact Builder placement contract and orientation at the v1276 receiver. It passed after 2.907 seconds with one payload read. The existing City placement at seed `1467945716` and original signed Saffrongate placement at seed `32231` remain separate historical evidence. The next gate is a native current-stage workday at these exact City mounts. Stock staffing, inventory, commerce, persistence, individual installed visual review and private catalog admission remain pending. [Native stall results](original-sunbarter-v1276-authored-market-stalls-native.json) · [Historical City placement](original-desert-city-markets-v1082-native.json)

```powershell
node tools/civilization/qualify-trade-building-family.mjs $builderCheckout $newReport 0 1 --workday=market-square --all-market-stalls --sources=r2:market-square:desert:large:03
```
