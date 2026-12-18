# Prestige detached development receiver

This developer patch preserves the verified joint hillside, paved-route, landing and reviewed-parcel selector from checkpoint `8217b5fa969e16f561e5002718cdbd12a47de8c3`. Its exact receiving base is `0f494415fa9bf10ad2dda2117a7941a98bd1c369`. The checked-in game and offline assets stay byte-identical to that base.

Create a disposable checkout of the receiving base and run:

```sh
gzip -dc "$PRESTIGE_DEV/prestige-joint-1371.patch.gz" | git -C "$PRESTIGE_SCRATCH" apply --check
gzip -dc "$PRESTIGE_DEV/prestige-joint-1371.patch.gz" | git -C "$PRESTIGE_SCRATCH" apply
```

The detached entry point is `preflightPrestigeParcels`. It compares reviewed sites using the same authenticated before-image, original and catalog eligibility. It preserves stock terrain, placement and navigation guards. Review requests and proposals convey no write authority. Any later installed qualification remains independently scoped.

The retained native witness covered the stock-approved 011 source in a controlled terrain scenario. The seven-node connection with five ordered pavers verified its exact door after native reopen. The rotation control used test-only orientation metadata. The runtime catalog, save formats and release package retained their previous bytes during this checkpoint.

Decoded patch SHA-256 `a06159763910cbe7ce1859f40c239f906521c2a63a26fe4b7881b49146adf223`.
