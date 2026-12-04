// M5 isolated offline browser candidate. Scoped static game assets only.
// Not a world save/migration or a new generator; CacheStorage remains separate
// from original per-seed localStorage and IndexedDB records.
// BUMP THIS CACHE ID whenever ANY cached asset changes before incorporation.
const CACHE_PREFIX='mythwrought-m5-shell-';
const CACHE_NAME=CACHE_PREFIX+'20261204-aw-lightning-rod-rc1';
const ASSET_RELEASE='20261204-aw-lightning-rod-rc1';
const SOURCE_ASSETS=[
  "./src/veilreach/generation.mjs",
  "./src/veilreach/source.mjs",
  "./src/veilreach/distance.mjs",
  "./src/veilreach/native-volume-appearance.mjs",
  "./src/veilreach/native-volume-close-baseline.mjs",
  "./src/veilreach/native-volume-exchange.mjs",
  "./src/veilreach/native-volume-frustum.mjs",
  "./src/veilreach/native-volume-gameplay-bridge.mjs",
  "./src/veilreach/native-volume-host.mjs",
  "./src/veilreach/native-volume-hybrid.mjs",
  "./src/veilreach/native-volume-material-art.mjs",
  "./src/veilreach/native-volume-mounted.mjs",
  "./src/veilreach/native-volume-production-draw.mjs",
  "./src/veilreach/native-volume-runtime.mjs",
  "./src/veilreach/native-volume-view-priority.mjs",
  "./src/veilreach/native-volume-witnessed-shell.mjs",
  "./src/veilreach/native-volume.mjs",
  "./src/veilreach/flight-stream.mjs",
  "./src/veilreach/flora.mjs",
  "./src/mining-trace.mjs",
  "./src/nonblock/staged-habitats.mjs",
  "./src/environment-ground.mjs",
  "./src/world-ascension/desert-ground.mjs",
  "./src/world-ascension/dry-basin.mjs",
  "./src/world-ascension/sandstone-arch.mjs",
  "./src/world-ascension/lost-oasis.mjs",
  "./src/world-ascension/desert-discoveries.mjs",
  "./src/world-ascension/lost-temple.mjs",
  "./src/world-ascension/aetherwilds-gateway.mjs",
  "./src/world-ascension/aetherwilds-relic-claim.mjs",
  "./src/world-ascension/aetherwilds-ore.mjs",
  "./src/world-ascension/aetherwilds-gateway-materials.mjs",
  "./src/aetherwilds/gateway.mjs",
  "./src/world-ascension/three-moon-observatory.mjs",
  "./src/world-ascension/hollow-sun.mjs",
  "./src/world-ascension/desert-celestial-forms.mjs",
  "./src/world-ascension/twin-maw-sentinel.mjs",
  "./src/world-ascension/desert-worldwyrm.mjs",
  "./src/world-ascension/fallen-stone-giant.mjs",
  "./src/age-of-integration/gameplay-transactions.mjs",
  "./src/age-of-integration/canonical-roster-owner.mjs",
  "./src/age-of-integration/original-mob-writer-retirement.mjs",
  "./src/age-of-integration/private-roster-adoption.mjs",
  "./src/age-of-integration/private-merchant-transactions.mjs",
  "./src/age-of-integration/private-temple-discovery.mjs",
  "./src/age-of-integration/private-temple-affiliation.mjs",
  "./src/age-of-integration/private-temple-landmark.mjs",
  "./src/age-of-integration/private-inventory-ports.mjs",
  "./src/age-of-harvest/item-catalog.mjs",
  "./src/age-of-harvest/starter-recipes.mjs",
  "./src/age-of-artifice/lr/loot.mjs",
  "./src/age-of-artifice/rm/catalog.mjs",
  "./src/age-of-artifice/cp/craft.mjs",
  "./src/age-of-discovery/adventure-commit-guard.mjs",
  "./src/age-of-discovery/atomic-trade-cancellation.mjs",
  "./src/age-of-discovery/commerce-quote.mjs",
  "./src/age-of-discovery/commerce-settlement.mjs",
  "./src/age-of-discovery/economic-transfer.mjs",
  "./src/age-of-discovery/pending-trade-plan.mjs",
  "./src/age-of-discovery/reserved-commerce.mjs",
  "./src/age-of-discovery/trade-recovery.mjs",
  "./src/age-of-divinity/pending-plans.mjs",
  "./src/age-of-divinity/canonical-actions.mjs",
  "./src/age-of-divinity/pending-headroom.mjs",
  "./src/age-of-divinity/covenants.mjs",
  "./src/age-of-divinity/policies.mjs",
  "./src/age-of-divinity/settlement.mjs",
  "./src/age-of-divinity/trials-discovery.mjs",
  "./src/age-of-integration/atomic-starter-defeat.mjs",
  "./src/age-of-integration/canonical-durable-starter-combat.mjs",
  "./src/age-of-integration/durable-attack-reservation.mjs",
  "./src/age-of-integration/exclusive-gameplay-world.mjs",
  "./src/age-of-integration/guarded-gameplay-host.mjs",
  "./src/age-of-integration/health-reservation.mjs",
  "./src/age-of-integration/nonlethal-starter-hit.mjs",
  "./src/age-of-integration/starter-attack-producer.mjs",
  "./src/age-of-integration/starter-combat-ports.mjs",
  "./src/age-of-integration/starter-loot-settlement.mjs",
  "./src/age-of-integration/unified-pending-guard.mjs",
  "./src/age-of-integration/private-starter-combat.mjs",
  "./src/civilization/game-host-fixture.mjs",
  "./src/civilization/private-inventory-view.mjs",
  "./src/civilization/private-oasis-fishing.mjs",
  "./src/civilization/oasis-shore-access.mjs",
  "./src/liquids/water/content/fishing-observation.mjs",
  "./src/liquids/water/content/original-oasis-fishing.mjs",
  "./src/age-of-harvest/activity.mjs",
  "./src/age-of-harvest/fishing-owner-observer.mjs",
  "./src/civilization/redwash-counter.mjs",
  "./src/civilization/grounded-service-visit.mjs",
  "./src/civilization/willowchoir-altar.mjs",
  "./src/civilization/trade-materializer.mjs",
  "./src/civilization/placement-owner.mjs",
  "./src/civilization/placement-recovery.mjs",
  "./src/civilization/placement-save-repair.mjs",
  "./src/civilization/placement-stage.mjs",
  "./src/civilization/village-road.mjs",
  "./src/civilization/site-discovery.mjs",
  "./src/civilization/road-placement.mjs",
  "./src/world-ascension/wilds-landmark-walk.mjs",
  "./src/world-ascension/wilds-landmarks.mjs",
  "./src/world-ascension/wilds-monuments.mjs",
  "./src/world-ascension/wilds-monument-site.mjs",
  "./src/world-ascension/wilds-monument-tiles.mjs",
  "./src/world-ascension/wilds-monument-source.mjs",
  "./src/world-ascension/wilds-canopies.mjs",
  "./src/world-ascension/wilds-families.mjs",
  "./src/world-ascension/wilds-family-materials.mjs",
  "./src/world-ascension/depth-residency.mjs",
  "./src/world-ascension/frostbound-ground.mjs",
  "./src/world-ascension/frostbound-ground-details.mjs",
  "./src/world-ascension/frostbound-landmarks.mjs",
  "./src/world-ascension/frostbound-surface-forest.mjs",
  "./src/frostbound/landmark-formations.mjs",
  "./src/frostbound/sleeping-titan.mjs",
  "./src/frostbound/frostfire-shrine.mjs",
  "./src/frostbound/broken-crown.mjs",
  "./src/frostbound/everfrozen-falls.mjs",
  "./src/frostbound/frostbound-gateway.mjs",
  "./src/frostbound/mammoth-graveyard.mjs",
  "./src/frostbound/giants-stairway.mjs",
  "./src/frostbound/crystal-labyrinth.mjs",
  "./src/frostbound/shattered-spire.mjs",
  "./src/frostbound/frozen-leviathan.mjs",
  "./src/frostbound/winter-kings-tomb.mjs",
  "./src/frostbound/icebound-fortress.mjs",
  "./src/frostbound/cathedral-of-eternal-winter.mjs",
  "./src/frostbound/sunken-temple.mjs",
  "./src/frostbound/hollow-glacier.mjs",
  "./src/frostbound/frostfather-grove.mjs",
  "./src/frostbound/forest-trees.mjs",
  "./src/frostbound/frost-berries.mjs",
  "./src/frostbound/forest-debris.mjs",
  "./src/frostbound/fallen-log.mjs",
  "./src/frostbound/snow-laden-bough.mjs",
  "./src/frostbound/frostbound-scenery.mjs",
  "./src/frostbound/frostfire-effects.mjs",
  "./src/world-ascension/surface-columns.mjs",
  "./src/frostbound/winter-ground-cover.mjs",
  "./src/world-ascension/underworld-entrance.mjs",
  "./src/world-ascension/mirrorfrost-pond.mjs",
  "./src/world-ascension/shattered-peaks-source.mjs",
  "./src/world-ascension/glass-cathedral.mjs",
  "./src/world-ascension/echoing-hall.mjs",
  "./src/world-ascension/obsidian-crown.mjs",
  "./src/world-ascension/crystal-sanctuary.mjs",
  "./src/world-ascension/vault-of-stone.mjs",
  "./src/world-ascension/dragonspine-ridge.mjs",
  "./src/world-ascension/sleeping-colossus.mjs",
  "./src/world-ascension/worldscar.mjs",
  "./src/world-ascension/starwatch-observatory.mjs",
  "./src/world-ascension/lost-valley.mjs",
  "./src/world-ascension/marble-labyrinth.mjs",
  "./src/world-ascension/peaks-cathedral-source.mjs",
  "./src/manual-biomes/shattered-peaks-basal.mjs",
  "./src/manual-biomes/shattered-peaks-colossal.mjs",
  "./src/manual-biomes/shattered-peaks-sp1.mjs",
  "./src/manual-biomes/shattered-peaks-strata.mjs",
  "./src/manual-biomes/shattered-peaks-subregions.mjs",
  "./src/manual-biomes/shattered-peaks-terrace.mjs",
  "./src/frostbound/mirrorfrost-weight.mjs",
  "./src/frostbound/s5-frozen-pond.mjs",
  "./src/living-underworld/city-floor-proposal.mjs",
  "./src/living-underworld/combined-stair-footprints.mjs",
  "./src/living-underworld/depth-calibrated-proposal.mjs",
  "./src/living-underworld/entrance-chamber.mjs",
  "./src/living-underworld/entrance-mesh-costs.mjs",
  "./src/living-underworld/drifting-stair-shape.mjs",
  "./src/living-underworld/generated-middle-stair.mjs",
  "./src/living-underworld/generated-deep-stair.mjs",
  "./src/living-underworld/middle-stair-staging.mjs",
  "./src/living-underworld/ordinary-surface-entrance.mjs",
  "./src/living-underworld/physical-connectivity-audit.mjs",
  "./src/living-underworld/procedural-core.mjs",
  "./src/living-underworld/protected-entrance-envelope.mjs",
  "./src/living-underworld/protected-subsurface-stairs.mjs",
  "./src/living-underworld/retained-switchback-descent-route.mjs",
  "./src/living-underworld/surface-entrance-proposal.mjs",
  "./src/living-underworld/walkable-entrance-stairs.mjs",
  "./src/living-underworld/worldwide-network.mjs",
  "./src/manual-biomes/environment-v7.mjs",
  "./src/manual-biomes/enchanted-tree-candidates.mjs",
  "./src/manual-biomes/enchanted-tree-footings.mjs",
  "./src/manual-biomes/enchanted-tree-overlap.mjs",
  "./src/manual-biomes/enchanted-tree-site-biome-cache.mjs",
  "./src/manual-biomes/enchanted-tree-source-cache.mjs",
  "./src/manual-biomes/enchanted-tree-walking-clearance.mjs",
  "./src/manual-biomes/environment-oasis.mjs",
  "./src/nonblock/candidate-effects.mjs",
  "./src/nonblock/candidate-families.mjs",
  "./src/nonblock/candidate-scene.mjs",
  "./src/nonblock/physical-fittings.mjs",
  "./src/nonblock/staged-inherited-families.mjs",
  "./src/nonblock-environments24/agave-rosette.mjs",
  "./src/nonblock-environments24/branching-crystal-cluster.mjs",
  "./src/nonblock-environments24/column-cactus.mjs",
  "./src/nonblock-environments24/geode-opening.mjs",
  "./src/nonblock-environments24/mineral-encrustation.mjs",
  "./src/nonblock-environments24/prickly-pear-cactus.mjs",
  "./src/nonblock-environments24/alpine-wildflower.mjs",
  "./src/nonblock-environments24/cave-formations.mjs",
  "./src/nonblock-environments24/cave-rubble-cluster.mjs",
  "./src/nonblock-environments24/desert-bloom.mjs",
  "./src/nonblock-environments24/desert-scrub.mjs",
  "./src/nonblock-environments24/dwarf-juniper.mjs",
  "./src/nonblock-environments24/frost-fern.mjs",
  "./src/nonblock-environments24/pebble-scatter.mjs",
  "./src/nonblock-environments24/saltgrass.mjs",
  "./src/nonblock-environments24/snowgrass.mjs",
  "./src/nonblock-environments24/tumblebrush.mjs",
  "./src/nonblock-fittings36/fittings-phase1.mjs",
  "./src/nonblock-fittings36/world-props.mjs",
  "./src/nonblock-scene48/enchanted-fungi.mjs",
  "./src/nonblock-scene48/flora-phase1.mjs",
  "./src/nonblock-scene48/forest-lichen-patch.mjs",
  "./src/nonblock-scene48/forest-moss-mat.mjs",
  "./src/nonblock-scene48/forest-phase1-candidates.mjs",
  "./src/nonblock-scene48/meadow-woodland.mjs",
  "./src/nonblock-scene48/undergrowth-phase1.mjs",
  "./src/nonblock-scene48/woodland-sapling.mjs",
  "./src/nonblock-scene48/woodland-shrub.mjs",
  "./src/mobs/animal-interactions.mjs",
  "./src/mobs/behavior.mjs",
  "./src/mobs/combat.mjs",
  "./src/mobs/companion.mjs",
  "./src/mobs/ecology.mjs",
  "./src/mobs/engine.mjs",
  "./src/mobs/familiar-wildlife.mjs",
  "./src/mobs/host-view.mjs",
  "./src/mobs/hostile-tactics.mjs",
  "./src/mobs/live-game.mjs",
  "./src/mobs/leased-live-game.mjs",
  "./src/age-of-integration/ordinary-roster-adoption.mjs",
  "./src/mobs/ecosystem-world-geometry.mjs",
  "./src/mobs/live-projectile-budget.mjs",
  "./src/mobs/cave-spawn-column.mjs",
  "./src/mobs/source-edit-epoch.mjs",
  "./src/mobs/live-render.mjs",
  "./src/mobs/movement.mjs",
  "./src/mobs/navigation.mjs",
  "./src/mobs/original-wildlife.mjs",
  "./src/mobs/roster-persistence.mjs",
  "./src/mobs/species.mjs",
  "./src/mobs/world-query.mjs",
  "./mob-preview/familiar-models.mjs",
  "./mob-preview/hostile-models.mjs",
  "./mob-preview/models.mjs",
  "./mob-preview/mythwrought-hostile-models.mjs",
  "./mob-preview/original-models.mjs",
  "./src/auto-integration-support/cave-clearance-proof.mjs",
  "./src/auto-integration-support/cave-entrance-contract.mjs",
  "./src/auto-integration-support/cave-socket-conflicts.mjs",
  "./src/auto-integration-support/cave-transition-provenance.mjs",
  "./src/auto-integration-support/snapshot-route-proof.mjs",
  "./src/cave-approaches/upper-network.mjs",
  "./src/deep-cave-network.mjs",
  "./src/deep-vault-galleries.mjs",
  "./src/east-gallery-cave.mjs",
  "./src/manual-caves/c6-far-wall-gpu.mjs",
  "./src/manual-caves/cave-voxel-world.mjs",
  "./src/manual-caves/deep-vault-bridges.mjs",
  "./src/manual-caves/east-gallery-intake.mjs",
  "./src/manual-caves/entrance-preflight.mjs",
  "./src/manual-caves/game-startup-contract.mjs",
  "./src/manual-caves/named-destination-audit.mjs",
  "./src/manual-caves/opt-in-runtime.mjs",
  "./src/manual-caves/preview.mjs",
  "./src/manual-caves/profile-store.mjs",
  "./src/manual-caves/source-composition.mjs",
  "./src/manual-caves/surface-transition.mjs",
  "./src/underground-switchback-descent.mjs",
  "./src/sky-atmosphere.mjs",
  "./src/sky-biome-adapter.mjs",
  "./src/sky-events.mjs",
  "./src/sky-moons.mjs",
  "./src/sky-stars.mjs",
  "./src/world-clock.mjs",
  "./src/sky-v6-adapter.mjs",
  "./",
  "./assets/icon.svg",
  "./index.html",
  "./manifest.webmanifest",
  "./src/auto-block-catalog/biome130/ancient-ruin-details.mjs",
  "./src/auto-block-catalog/biome130/ancient-ruin-foundations.mjs",
  "./src/auto-block-catalog/biome130/ancient-ruin-fragments.mjs",
  "./src/auto-block-catalog/biome130/architecture-091-093.mjs",
  "./src/auto-block-catalog/biome130/architecture-094-096.mjs",
  "./src/auto-block-catalog/biome130/architecture-097-100.mjs",
  "./src/auto-block-catalog/biome130/desert-organics.mjs",
  "./src/auto-block-catalog/biome130/desert.mjs",
  "./src/auto-block-catalog/biome130/dungeon-components-081-083.mjs",
  "./src/auto-block-catalog/biome130/dungeon-components-084-086.mjs",
  "./src/auto-block-catalog/biome130/dungeon-components-087-090.mjs",
  "./src/auto-block-catalog/biome130/enchanted-flora.mjs",
  "./src/auto-block-catalog/biome130/enchanted-geology.mjs",
  "./src/auto-block-catalog/biome130/enchanted-ground.mjs",
  "./src/auto-block-catalog/biome130/enchanted-roots.mjs",
  "./src/auto-block-catalog/biome130/enchanted-wood.mjs",
  "./src/auto-block-catalog/biome130/formations.mjs",
  "./src/auto-block-catalog/biome130/frozen-ice.mjs",
  "./src/auto-block-catalog/biome130/glacial-materials.mjs",
  "./src/auto-block-catalog/biome130/ice-formations.mjs",
  "./src/auto-block-catalog/biome130/mountain-cliff-surfaces.mjs",
  "./src/auto-block-catalog/biome130/mountain-final-geology.mjs",
  "./src/auto-block-catalog/biome130/mountain-foundations.mjs",
  "./src/auto-block-catalog/biome130/mountain-materials.mjs",
  "./src/auto-block-catalog/biome130/mountain-ore-geology.mjs",
  "./src/auto-block-catalog/biome130/natural-leaves-122-124.mjs",
  "./src/auto-block-catalog/biome130/natural-leaves-125-127.mjs",
  "./src/auto-block-catalog/biome130/natural-leaves-128-130.mjs",
  "./src/auto-block-catalog/biome130/raw-logs-113-115.mjs",
  "./src/auto-block-catalog/biome130/raw-logs-116-118.mjs",
  "./src/auto-block-catalog/biome130/raw-logs-119-121.mjs",
  "./src/auto-block-catalog/biome130/snow-foundations.mjs",
  "./src/auto-block-catalog/biome130/snow-organics.mjs",
  "./src/auto-block-catalog/biome130/stone-101-103.mjs",
  "./src/auto-block-catalog/biome130/stone-104-106.mjs",
  "./src/auto-block-catalog/biome130/stone-107-109.mjs",
  "./src/auto-block-catalog/biome130/stone-110-112.mjs",
  "./src/auto-block-catalog/biome130/underground-civilization-completion.mjs",
  "./src/auto-block-catalog/biome130/underground-civilization-details.mjs",
  "./src/auto-block-catalog/biome130/underground-civilization-foundations.mjs",
  "./src/biome130-registry.mjs",
  "./src/block-packs/pack-1/builder-handoff.mjs",
  "./src/block-packs/pack-1/construction-stress.mjs",
  "./src/block-packs/pack-1/core-masonry.mjs",
  "./src/block-packs/pack-1/fixture.mjs",
  "./src/block-packs/pack-1/floral-fixture.mjs",
  "./src/block-packs/pack-1/floral-forms.mjs",
  "./src/block-packs/pack-1/floral-gallery.mjs",
  "./src/block-packs/pack-1/foliage-fixture.mjs",
  "./src/block-packs/pack-1/foliage-gallery.mjs",
  "./src/block-packs/pack-1/gallery.mjs",
  "./src/block-packs/pack-1/garden-components.mjs",
  "./src/block-packs/pack-1/garden-fixture.mjs",
  "./src/block-packs/pack-1/garden-gallery.mjs",
  "./src/block-packs/pack-1/manifest.json",
  "./src/block-packs/pack-1/physical-foliage.mjs",
  "./src/block-packs/pack-1/stone-shape-fixture.mjs",
  "./src/block-packs/pack-1/stone-shape-gallery.mjs",
  "./src/block-packs/pack-1/stone-shapes.mjs",
  "./src/block-packs/pack-1/structure-handoff.mjs",
  "./src/block-packs/pack-1/webgl2-candidates.mjs",
  "./src/block-packs/pack-1/webgl2-preview.mjs",
  "./src/block-packs/pack-2/definitions.mjs",
  "./src/block-packs/pack-2/ground.mjs",
  "./src/block-packs/pack-2/infrastructure.mjs",
  "./src/block-packs/pack-2/joinery.mjs",
  "./src/block-packs/pack-2/manifest.json",
  "./src/block-packs/pack-2/water.mjs",
  "./src/block-packs/pack-3/catalog.mjs",
  "./src/block-packs/pack-3/fixture.mjs",
  "./src/block-packs/pack-3/fortified-fixture.mjs",
  "./src/block-packs/pack-3/fortified-pieces.mjs",
  "./src/block-packs/pack-3/manifest.mjs",
  "./src/block-packs/pack-3/monumental-fixture.mjs",
  "./src/block-packs/pack-3/monumental-pieces.mjs",
  "./src/block-packs/pack-3/ornamental-fixture.mjs",
  "./src/block-packs/pack-3/ornamental-pieces.mjs",
  "./src/block-packs/pack-3/roof-geometry-fixture.mjs",
  "./src/block-packs/pack-3/roof-geometry.mjs",
  "./src/block-packs/pack-3/roofing-materials.mjs",
  "./src/block-packs/pack-4/builder-handoff.mjs",
  "./src/block-packs/pack-4/fixture.mjs",
  "./src/block-packs/pack-4/furnishings.mjs",
  "./src/block-packs/pack-4/gpu-residency-budget.mjs",
  "./src/block-packs/pack-4/hearth-civic.mjs",
  "./src/block-packs/pack-4/interaction-handoff.mjs",
  "./src/block-packs/pack-4/lighting.mjs",
  "./src/block-packs/pack-4/manifest.json",
  "./src/block-packs/pack-4/preview-utils.mjs",
  "./src/block-packs/pack-4/windows.mjs",
  "./src/block-packs/pack-5/architectural-surfaces.mjs",
  "./src/block-packs/pack-5/civic-interiors.mjs",
  "./src/block-packs/pack-5/fixture.mjs",
  "./src/block-packs/pack-5/fortified-specialties.mjs",
  "./src/block-packs/pack-5/manifest.json",
  "./src/block-packs/pack-5/residential-furnishings.mjs",
  "./src/block-packs/pack-5/shop-workshop.mjs",
  "./src/block-packs/pack-5/workshop-fixtures.mjs",
  "./src/blocks.mjs",
  "./src/branched-cave-world.mjs",
  "./src/builder-assets/biome130.mjs",
  "./src/builder-assets/manual-five-pack-live.mjs",
  "./src/builder-assets/manual-five-pack.mjs",
  "./src/builder-assets/manual14-layer.mjs",
  "./src/builder-assets/manual14-mesh.mjs",
  "./src/builder-assets/pack2.mjs",
  "./src/builder-assets/pack3-live.mjs",
  "./src/builder-assets/pack3-palette.mjs",
  "./src/builder-assets/pack3-portable.mjs",
  "./src/builder-assets/pack3-runtime.mjs",
  "./src/builder-assets/pack3.mjs",
  "./src/camera.mjs",
  "./src/canopy-walkway.mjs",
  "./src/canopy.mjs",
  "./src/carved-masonry.mjs",
  "./src/carved-trim.mjs",
  "./src/cave-candidate-validation.mjs",
  "./src/cave-runes.mjs",
  "./src/cave-thresholds.mjs",
  "./src/chunks.mjs",
  "./src/crafted-timber.mjs",
  "./src/creative-integration/g2-control-state.mjs",
  "./src/creative-integration/g2-flight.mjs",
  "./src/creative-integration/g2-landing.mjs",
  "./src/creative-integration/g2-streaming.mjs",
  "./src/creative-integration/registry-snapshot.mjs",
  "./src/creative-integration/registry-validation.mjs",
  "./src/depth-mesh.mjs",
  "./src/depth.mjs",
  "./src/edit-echo.mjs",
  "./src/edit-feedback.mjs",
  "./src/experimental-cave-route.mjs",
  "./src/exploration-cues.mjs",
  "./src/exploration-map.mjs",
  "./src/fallen-giant.mjs",
  "./src/foreground.mjs",
  "./src/gpu-pipeline.mjs",
  "./src/gpu-recovery.mjs",
  "./src/grotto.mjs",
  "./src/grove.mjs",
  "./src/input.mjs",
  "./src/interactions/shape-edit-transaction.mjs",
  "./src/layout.mjs",
  "./src/live-voxel-world.mjs",
  "./src/app-update.mjs",
  "./src/gameplay-recorder.mjs",
  "./src/main.mjs",
  "./src/manual-biomes/desert-m3.mjs",
  "./src/manual-biomes/desert-bilateral-rgb.mjs",
  "./src/manual-biomes/desert-seam-vertex-tint.mjs",
  "./src/manual-biomes/desert-seam-invalidation.mjs",
  "./src/manual-biomes/exploration-ink.mjs",
  "./src/manual-biomes/m2-runtime-bridge.mjs",
  "./src/manual-biomes/m5-offline-registration.mjs",
  "./src/manual-biomes/mountain-pass-v5.mjs",
  "./src/manual-biomes/v6-balanced-biomes.mjs",
  "./src/manual-biomes/overland-walk-m5.mjs",
  "./src/manual-biomes/profile-storage.mjs",
  "./src/manual-biomes/profile-world.mjs",
  "./src/manual-biomes/snowy-s17-fresh-source.mjs",
  "./src/manual-biomes/snowy-s12-natural-conifer-prototypes.mjs",
  "./src/manual-biomes/snowy-s14-edge-pigment.mjs",
  "./src/manual-biomes/snowy-s10-single-mesh-scratch-pigment.mjs",
  "./src/manual-biomes/mountain-v8-candidate.mjs",
  "./src/manual-biomes/mountain-v8-materials.mjs",
  "./src/manual-biomes/mountain-v8-isolated-storage.mjs",
  "./src/manual-biomes/mountain-v8-source-adapter.mjs",
  "./src/manual-biomes/mountain-v8-physical-column.mjs",
  "./src/manual-biomes/mountain-v8-runtime-terrain.mjs",
  "./src/manual-biomes/mountain-v8-runtime-conifers.mjs",
  "./src/manual-biomes/mountain-v8-vegetation-cells.mjs",
  "./src/manual-biomes/mountain-v8-new-world-admission.mjs",
  "./src/manual-biomes/shoulder-traversal.mjs",
  "./src/manual-biomes/three-regions-m4.mjs",
  "./src/meadow.mjs",
  "./src/mirror.mjs",
  "./src/moonbells.mjs",
  "./src/natural-geology-kit.mjs",
  "./src/pack2-integration.mjs",
  "./src/pack2-world.mjs",
  "./src/pack5-integration/blueprint-handoff.mjs",
  "./src/pack5-integration/catalog.mjs",
  "./src/pack5-integration/construction-layer.mjs",
  "./src/pack5-integration/final-integration-handoff.json",
  "./src/pack5-integration/live-adapter.mjs",
  "./src/pack5-integration/placement-preflight.mjs",
  "./src/pack5-integration/sidecar-storage.mjs",
  "./src/pack5-integration/terrain-buffer.mjs",
  "./src/persistence.mjs",
  "./src/physical-construction-kit.mjs",
  "./src/physics.mjs",
  "./src/pilgrim-court-sites.mjs",
  "./src/preflight.mjs",
  "./src/render-budget.mjs",
  "./src/ridge-strata.mjs",
  "./src/rotunda-approach-stones.mjs",
  "./src/ruined-bridge.mjs",
  "./src/seeds.mjs",
  "./src/shape-prototypes.mjs",
  "./src/sky.mjs",
  "./src/south-gallery-cave.mjs",
  "./src/stone-rotunda-v2.mjs",
  "./src/stone-rotunda.mjs",
  "./src/storybook-materials.mjs",
  "./src/storybook-roof.mjs",
  "./src/surface-regions/regions.mjs",
  "./src/vault.mjs",
  "./src/voxel-canopy-gate.mjs",
  "./src/voxel-forest-twinwood.mjs",
  "./src/voxel-groves.mjs",
  "./src/voxel-landmarks.mjs",
  "./src/voxel-orientation-edit-guard.mjs",
  "./src/voxel-orientation-envelope.mjs",
  "./src/voxel-orientation-sidecar.mjs",
  "./src/voxel-pilgrim-court.mjs",
  "./src/voxel-ruined-arch.mjs",
  "./src/voxel-shape-fit.mjs",
  "./src/voxel-shape-interactions.mjs",
  "./src/voxel-trees.mjs",
  "./src/voxel-watchtower.mjs",
  "./src/voxel.mjs",
  "./src/floating-islands/sky-runtime-adapter.mjs",
  "./src/floating-islands/sky-source-mesh.mjs",
  "./src/world-height.mjs",
  "./src/world-height-stream.mjs",
  "./src/world-height-budget.mjs",
  "./src/world-height-mesh-pages.mjs",
  "./src/world-height-natural-contract.mjs",
  "./src/world-height-profile-world.mjs",
  "./src/pack5-integration/upper-sections.mjs",
  "./src/west-gallery-world.mjs",
  "./src/world-atmosphere/canopy-bridges.mjs",
  "./styles.css",
  "./sw-m5.js",
  "./src/creative-integration/creative-catalog.mjs",
  "./src/creative-integration/creative-history.mjs",
  "./src/creative-integration/creative-voxel-batch.mjs",
  "./src/creative-integration/creative-inventory.mjs",
  "./src/creative-integration/creative-thumbnails.mjs",
  "./src/navigation00/navigation-adapter.mjs",
  "./src/navigation00/navigation-gesture-history.mjs",
  "./src/navigation00/navigation-gestures.mjs",
  "./src/navigation00/navigation-height-observation.mjs",
  "./src/navigation00/navigation-live-observation.mjs",
  "./src/navigation00/navigation-location-readout.mjs",
  "./src/navigation00/navigation-map-hit-test.mjs",
  "./src/navigation00/navigation-map-pointer.mjs",
  "./src/navigation00/navigation-map-reflow.mjs",
  "./src/navigation00/navigation-map-session.mjs",
  "./src/navigation00/navigation-marker-history.mjs",
  "./src/navigation00/navigation-observation-catalog.mjs",
  "./src/navigation00/navigation-observed-landmarks.mjs",
  "./src/navigation00/navigation-observed-marker-adapter.mjs",
  "./src/navigation00/navigation-observed-readout-adapter.mjs",
  "./src/navigation00/navigation-paint.mjs",
  "./src/navigation00/navigation-projection.mjs",
  "./src/navigation00/navigation-safe-area.mjs",
  "./src/navigation00/navigation-safe-controls.mjs",
  "./src/navigation00/navigation-surface-witness.mjs",
  "./src/navigation00/navigation-touch-guard.mjs",
  "./src/navigation00/navigation-viewport.mjs",
  "./src/navigation00/observed-landmarks.mjs",
  "./src/navigation00/observed-navigation.mjs"
];
const assetUrls=SOURCE_ASSETS.map(p=>new URL(p,self.registration.scope).href);
const allowed=new Set(assetUrls);

self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE_NAME);
    try {
      // Fetch all assets from a query-versioned origin URL. An older active
      // cache-first worker can otherwise serve OLD index.html/main.mjs to this
      // new install. Old workers deliberately bypass any query request.
      // Cache under CANONICAL query-free URLs for genuine offline operation.
      // Fail atomically if even one source is missing; preserve previous-good.
      // Earlier genuine V6 WebGL2 run #44626707681 documented a
      // 180-second install stuck on a ZERO-entry candidate cache.
      // The old 12-wide Promise.all waited for EVERY response BEFORE writing
      // even the first entry. Stream each verified source into CacheStorage
      // promptly and reduce simultaneous fetch/cache work to six requests,
      // preserving the exact full-shell and previous-good atomic contracts.
      // Do NOT allow an incomplete shell to activate or mix with older code.
      const batchWidth=6;
      for(let i=0;i<assetUrls.length;i+=batchWidth){
        const written=await Promise.allSettled(
          assetUrls.slice(i,i+batchWidth).map(async url=>{
            try{
              const freshUrl=new URL(url);
              freshUrl.searchParams.set('mw-cache-install',CACHE_NAME);
              const response=await fetch(new Request(freshUrl.href,{
                cache:'reload',credentials:'same-origin'
              }));
              if(!response.ok||response.type==='opaque')
                throw Error('HTTP '+response.status);
              await cache.put(url,response);
            }catch(error){
              throw Error('Cannot verify/cache original source '+url+
                ' in batch '+Math.floor(i/batchWidth)+': '+String(error));
            }
          }));
        const failed=written.find(result=>result.status==='rejected');
        if(failed)throw failed.reason;
      }
      // Cache existence is not installation success. Prove the entire atomic
      // shell, including authentic REC and same-install release marker, first.
      const files=await cache.keys();
      const index=await cache.match(new URL('index.html',self.registration.scope).href);
      const html=index?await index.text():'';
      if(files.length!==allowed.size||
          !html.includes('data-mw-release="'+ASSET_RELEASE+'"')||
          !html.includes('id="captureToggle"'))
        throw Error('Incomplete/mismatched PWA shell: cached='+
          files.length+' expected='+allowed.size+
          ' index='+Boolean(index));
      // Only a fully verified new shell can replace the previous-good worker.
      await self.skipWaiting();
    }catch(error){
      // Two install/update attempts can overlap on the SAME cache name.
      // A failed late attempt must not erase a complete, already verified
      // shell installed by another attempt. Preserve only a genuinely
      // complete, REC-capable immutable shell; incomplete shells fail closed.
      let complete=false;
      try {
        const current=await caches.open(CACHE_NAME);
        const keys=await current.keys();
        if(keys.length===allowed.size){
          const response=await current.match(new URL('index.html',
            self.registration.scope).href);
          const html=response?await response.text():'';
          complete=html.includes('data-mw-release="'+ASSET_RELEASE+'"')&&
            html.includes('id="captureToggle"');
        }
      }catch(verifyError){
        console.error('MYTHWROUGHT PWA FAILED CACHE VERIFICATION',
          String(verifyError));
      }
      console.error('MYTHWROUGHT PWA ATOMIC INSTALL FAILED',
        String(error),'complete-verified-cache-preserved='+complete);
      if(!complete)await caches.delete(CACHE_NAME);
      throw error;
    }
  })());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    // Never purge a previous-good game-shell cache during an app upgrade.
    // The current cache was fully verified before skipWaiting(); keeping the
    // older shell permits recovery if this browser installation goes wrong.
    // World saves in localStorage/IndexedDB are never touched by this worker.
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  const req=event.request,url=new URL(req.url);
  if(req.method!=='GET'||url.origin!==self.location.origin||
      !url.href.startsWith(self.registration.scope))return;
  const root=new URL('./',self.registration.scope);
  const index=new URL('index.html',root);
  const canonical=new URL(url.href);
  canonical.search='';canonical.hash='';
  // Ordinary Home Screen boot uses ONLY the atomically verified cache;
  // never attempt a network request during an offline M5 reload.
  // Explicit user-initiated ?mw-refresh=release is online-first.
  if(req.mode==='navigate'&&(canonical.href===root.href||
      canonical.href===index.href)){
    const explicitRefresh=url.searchParams.size===1&&
      url.searchParams.get('mw-refresh')===ASSET_RELEASE;
    event.respondWith((async()=>{
      const cache=await caches.open(CACHE_NAME);
      const cached=async()=>await cache.match(index.href)||
        await cache.match(root.href)||Response.error();
      if(explicitRefresh){
        if(self.navigator.onLine===false)return cached();
        try{
          const fresh=await fetch(req,{cache:'no-store'});
          if(fresh.ok&&fresh.type!=='opaque')return fresh;
        }catch(_){}
      }
      return await cached();
    })());return;
  }
  // All release-pinned game modules and CSS map to the same cache bank
  // for offline use; other query requests bypass this worker.
  const pinned=url.searchParams.size===1&&
    url.searchParams.get('mw-release')===ASSET_RELEASE&&
    (canonical.pathname.endsWith('.mjs')||canonical.href===new URL('styles.css',root).href);
  if(url.search&&!pinned)return;
  if(!allowed.has(canonical.href))return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE_NAME);
    return await cache.match(canonical.href,{ignoreVary:false})||fetch(req);
  })());
});
