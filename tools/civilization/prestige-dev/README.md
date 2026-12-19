# Prestige development receiver

The current Alpha development checkout includes the Prestige planner directly.
Use `preflightPrestigeParcels` on an isolated, authenticated before-image.
Do not apply the historical detached layers below to this checkout again.

- **Roads:** straight reviewed roads keep their existing behavior. The bounded
  planner can detour around standing protected features, then uses the stock
  paving owner and walkability checks. The Pinewick witness uses test-only
  endpoints on the actual court-floor and canopy-gate terrain.
- **Footing:** mark a reviewed parcel `scoutFooting: true` to try a bounded,
  read-only relocation after all reviewed options fail. The tool returns a
  separate suggestion, never a placement plan or a carried-over road approval.
  Review the new lot, then run the regular preflight and actual qualification.
- **Grass edges:** opt in with `sharedYardEdge` for same-session plain cosmetic
  grass only. Hard footprint, access, paths, fences, saved edits, protected
  features and unverifiable claims still refuse. The positive overlap witness
  is controlled; the native Craggrove scan found no real pair that benefited.

Batch screening and exact intrinsic reuse are documented in
[Prestige throughput tools](THROUGHPUT.md). These checks never admit a building.

## Archived detached layers
This developer patch preserves the verified joint hillside, paved-route, landing and reviewed-parcel selector from checkpoint `8217b5fa969e16f561e5002718cdbd12a47de8c3`. Its exact receiving base is `0f494415fa9bf10ad2dda2117a7941a98bd1c369`. The checked-in game and offline assets stay byte-identical to that base.

Create a disposable checkout of the receiving base and run:

```sh
gzip -dc "$PRESTIGE_DEV/prestige-joint-1371.patch.gz" | git -C "$PRESTIGE_SCRATCH" apply --check
gzip -dc "$PRESTIGE_DEV/prestige-joint-1371.patch.gz" | git -C "$PRESTIGE_SCRATCH" apply
```

The detached entry point is `preflightPrestigeParcels`. It compares reviewed sites using the same authenticated before-image, original and catalog eligibility. It preserves stock terrain, placement and navigation guards. Review requests and proposals convey no write authority. Any later installed qualification remains independently scoped.

The retained native witness covered the stock-approved 011 source in a controlled terrain scenario. The seven-node connection with five ordered pavers verified its exact door after native reopen. The rotation control used test-only orientation metadata. The runtime catalog, save formats and release package retained their previous bytes during this checkpoint.

Decoded patch SHA-256 `a06159763910cbe7ce1859f40c239f906521c2a63a26fe4b7881b49146adf223`.

## Suppressed grove fill protection

The supplemental developer patch applies in the detached checkout after the joint layer at Business checkpoint `fc866827a5bd63e5b5b76d8d80361b9eb727e12f`.

```sh
gzip -dc "$PRESTIGE_DEV/suppressed-grove-fill.patch.gz" | git -C "$PRESTIGE_SCRATCH" apply --check
gzip -dc "$PRESTIGE_DEV/suppressed-grove-fill.patch.gz" | git -C "$PRESTIGE_SCRATCH" apply
```

The fill guard recognizes an ordinary grove cell that the live Desert profile suppresses. Visible trees, named features, saved edits and protected neighbors still refuse. Use the reviewed production overlay builder with the active production catalog to retain authored material variants.

One detached Desert Village placement preserved six existing lots and all 493 existing pavers. Native material and doorway checks passed. Stock movement through the doorway in both directions, Settings Save and an independent offline reopen also passed. The original already held the same Village catalog eligibility.

## Deferred road Pack 3 owner adapter

The supplemental developer patch applies after the joint layer and the grove fill protection. The joint layer passes `retainPack3Owner` to the stock road stage for a hillside deferred road, but `prepareRoadPlacement` ignored that option. On a world with no Pack 3 content, the road stage then read its `before` without the empty Pack 3 owner that the placement stage had read. The materializer refused every such mount with "Hillside deferred paving differs from the exact plan", even when the paving cells were identical.

```sh
gzip -dc "$PRESTIGE_DEV/deferred-road-pack3-owner.patch.gz" | git -C "$PRESTIGE_SCRATCH" apply --check
gzip -dc "$PRESTIGE_DEV/deferred-road-pack3-owner.patch.gz" | git -C "$PRESTIGE_SCRATCH" apply
```

The option now retains the owner for that caller only. The Pack 3 overlay-generation guard still applies whenever Pack 3 content is mounted. The patch enabled the first pristine-site Prestige plan and native mount: [Screeledge at v120 Craggrove](../../../docs/developer-checkpoints/evidence/2026-12-18/screeledge-craggrove-v120-prestige/README.md).

Decoded patch SHA-256 `d73f09a9b0b331506b89b613b63a30351b72a58ea22cf792c8e25a6ce3766299`.
