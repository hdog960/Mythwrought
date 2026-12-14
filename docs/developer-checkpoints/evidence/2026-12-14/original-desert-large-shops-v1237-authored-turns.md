# Original Desert City trade fixtures

The native City service audit can now use a frozen R2 Builder placement fixture when explicitly selected. It verifies the fixture source version, original witness digest and native snapshot, then gives the existing terrain and materializer owners the authored orientation contract. The bookshop's verified turn is 2 and the jeweler's is 1. Both original contracts keep the 3,000-cell foundation allowance, four-cell depth and four-cell rise. The default source-derived audit continues to use its existing placement contract.

The frozen fixture inventory contains 22 City-size R2 trade sources in the four supported roles. Twenty have an authored orientation contract that excludes north, including four bookshops, six jewelers, five tailors and five butchers. That metadata count identifies where the same audit entry applies. The native runs below exercise the two exact Desert sources.

## First natural City site

The audit ran from published v1237 checkpoint `2e566b7f8548e9a6b48d344314b4fdab8a48306b` with isolated tool implementation `0d7dc65ea3e588ac37c23bd6d4a9b39a52246a11`. Seed `1467945716`, region `3,-1`, used the original `mythwrought-world-ascension-v120` terrain.

| Exact original | Accepted placement | Foundations | Interior positions | Workday ticks each direction |
| --- | --- | ---: | ---: | ---: |
| `r2:bookshop:desert:large:03`, `40b64ff1de62f7367694ce1d67c8e882ae63141bdcbe6beae4ab7de9b799df2c` | `[2714,10,-339]`, turn 2 | 2,126 | 882 | 1,012 |
| `r2:jeweler:desert:large:03`, `938d47d21100f8ba1a9ae14271ba0524a11e4680e241ec2cd29cb812cb64f8e4` | `[2664,12,-273]`, turn 1 | 1,836 | 728 | 944 |

The run took 50.624 seconds with two authenticated geometry reads, including one verified transfer. An earlier start on the older renderer checkout stopped before generating placement results and supplied that one cached payload. Each report retains the original counter fixture, public entrance, bidirectional staff route, authored source fingerprint and its own cold native stage. The surveyed world's save remained byte-identical. These are separate native placements at one natural site. [Native report](original-desert-large-shops-v1237-first-authored-turns-native.json) · [Bookshop stage](original-desert-large-shops-v1237-first-authored-turns-native.json.r2-bookshop-desert-large-03.stage.json.gz) · [Jeweler stage](original-desert-large-shops-v1237-first-authored-turns-native.json.r2-jeweler-desert-large-03.stage.json.gz)

Run the same audit from a clean receiver checkout against frozen Builder `adcdef7351e4c18a0129c50624cad4f7889e828b`. The geometry directory holds authenticated disposable transfers. The native stage files are gzip-compressed copies of the exact audit outputs and can be restored beside the original report when a follow-up takes an existing terrain witness.

```powershell
node tools/civilization/audit-original-city-service-terrain.mjs $builderCheckout $newReport 1467945716 mythwrought-world-ascension-v120 '3,-1' 'r2:bookshop:desert:large:03' 'r2:jeweler:desert:large:03' --authored-trade-fixtures "--geometry-directory=$transferDirectory"
```

## Second independent natural City site

The same exact runtime and fixture reader tested seed `1417612859` at region `0,-4`. The first report pinned both original turns. Both sources reused authenticated transfers with zero archive reads.

| Exact original | Accepted placement | Foundations | Interior positions | Workday ticks each direction |
| --- | --- | ---: | ---: | ---: |
| Bookshop | `[392,11,-2766]`, turn 2 | 2,567 | 882 | 1,012 |
| Jeweler | `[400,11,-2768]`, turn 1 | 2,226 | 728 | 944 |

The 53.988-second run evaluated four poses per source. Every stage was reopened against the exact seed, site, version and orientation. The saved source world remained unchanged. Each receipt covers one independently mounted shop at its original scope. Installed visuals, grounded circulation, commerce, and catalog admission remain open for both exact versions. [Independent native report](original-desert-large-shops-v1237-independent-authored-turns-native.json) · [Bookshop stage](original-desert-large-shops-v1237-independent-authored-turns-native.json.r2-bookshop-desert-large-03.stage.json.gz) · [Jeweler stage](original-desert-large-shops-v1237-independent-authored-turns-native.json.r2-jeweler-desert-large-03.stage.json.gz)
