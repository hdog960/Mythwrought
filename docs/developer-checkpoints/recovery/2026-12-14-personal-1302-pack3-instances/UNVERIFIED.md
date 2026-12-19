# UNVERIFIED Pack 3 native strip instances

The qualified base is canonical v1276 checkpoint 1302, `6e0703ce43b01d2a8798706a18dc5680bffac3d9`, with recorded implementation `c217823ad3bcf777fc157977073f6f9f70fd1c03`. The active session is `personal-20261214-alpha-takeover-01`. The earlier Metal fan rejection at recovery `5480a57065b590dad0f33ec5cc879881b5dca47c` still applies to the fan experiment.

The [native-only candidate](../../evidence/2026-12-14/pack3-order-exact-instance-native.json) at `a161beeb79cefd7270d0345ba6c96444f4f07322` uses a contiguous suffix of original opaque Pack 3 roof quads. The five per-instance selectors `[0,1,0,2,3]` keep both original ordered triangles and produce one degenerate triangle. Every instance consumes all five device-renderer inputs. The reduced indexed triangle prefix keeps exact literal positions, UVs and lit colors and retains budget for its Metal UInt16 rewrite. Native placement defaults to the existing disabled policy.

The native proof authenticates Builder `adcdef7351e4c18a0129c50624cad4f7889e828b`, tree `37724a4ae58188243c8482dc97f36ba1cdc39b37`. Enchanted Forest Small House 006 fits at 24,000 inputs, 9,939 vertices and 381,800 bytes, with 46,440 more bytes reserved for an existing Metal prefix rewrite. Snow Small House 006 fits at 24,000 inputs, 11,476 vertices and 361,364 bytes, with 41,520 more bytes reserved. Both stay below 432,000 bytes including that reservation. Source attribute expansions, edits, collision and cold exact saved Pack 3 overlays passed. The whole authentic Temperate Small House 005 still refuses before mutation. Blank and mixed-material suffixes refuse.

Authenticated natural seed 180 upper owner `[2,1,6]` uses 1,404,804 CPU staging bytes and 714,680 aggregate section bytes including the Metal reservation. The exact 2 MiB staging boundary passes, with refusal at four more bytes. Existing 864 KiB upper section, eight physical upper owners and aggregate limits remain in effect. Fifty-eight focused previous native cases passed. Exact output SHA-256 is `b9b5d69167e94592a789d596ec7cff952c896392013ad969b7e099a233fe9519`.

Reopen the exact checkpoint and recovery ref then inspect these scoped commits in a detached worktree. No canonical ownership or admissions come from this ref. Reproduce with Node 24+, the authorized pinned Builder worktree and a fresh report path.

~~~text
node tests/civ-pack3-roof-instancing-native.mjs <pinned-builder> docs/developer-checkpoints/evidence/2026-12-14/forest-market-large-01-pack3-1290-native/neighbor.json.gz <new-report.json>
node --test tests/pack3-literal-roof.test.mjs tests/pack3-dense-builder-budget.test.mjs tests/pack3-runtime-stage.test.mjs tests/upper-compact-roof-staging.test.mjs tests/shared-world-height-h3-budget.test.mjs tests/shared-world-height-h6-bounded.test.mjs
~~~

The next verification is a privately staged, loopback-only stock renderer test using the exact natural Forest owner. It must attest a flat-free five-input strip, compare original pixels at the unchanged strict above/detail/below gates and preserve context recovery, owner retirement and verified cold reload. Native results establish application budget counts and byte-exact source expansion. GPU performance and shipping physical iPhone behavior remain pending. No whole original building, settlement, device or production acceptance is claimed.

The no-flat array draw uses the native Metal strip on ANGLE main. Installed engines still need actual conformance and physical device measurements. [ANGLE array draw](https://chromium.googlesource.com/angle/angle/+/main/src/libANGLE/renderer/metal/ContextMtl.mm#492) · [ANGLE indexed provoking-vertex rewrite](https://chromium.googlesource.com/angle/angle/+/main/src/libANGLE/renderer/metal/ProvokingVertexHelper.mm#146) · [WebGL 2 instancing](https://registry.khronos.org/webgl/specs/latest/2.0/)

