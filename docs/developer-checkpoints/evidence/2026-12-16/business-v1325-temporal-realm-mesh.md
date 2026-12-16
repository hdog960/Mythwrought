# Aetherwilds temporal column mesh

The existing native Aetherwilds mesher now accepts the admitted temporal column view. Cell and neighbor reads outside that view resolve to air before any terrain lookup. The stock lifetime derives that view from its own Aetherwilds source. It releases the old source when a new life begins. The same mesh material, vertex ordering, section limits and cap checks remain in force.

The seed 19 v45 default arrival section in chunk [−123,−127] remains byte-identical to the pinned v874 mesh. It contains 496,152 bytes and has SHA256 `ab5dd3d661aa868d56dc8c66b68827f31f455fa48c284bc6658043b2efa63cc3`. The authenticated nine-column arrival emits 38,232 bytes in runtime section 1 with every vertex inside the admitted X/Z bounds. Before arrival and after death the same request emits an empty mesh. Native active-realm reopen and historical replay reproduce the exact arrays. A zero-byte cap refuses the nonempty mesh.

The negative-coordinate chunk seam control reveals 24 triangles when the adjacent column is outside the view and culls those triangles once the neighbor is admitted. The independent stream retry regression also passed. Five focused tests passed on Node 24.22.3 in 11.417 wall seconds during the isolated Chromium equipment replay. The renderer and package retain their prior physical budgets. Exact v1325 release `20261216-temporal-realm-mesh-rc1` verifies 1,518 manifest entries and links 1,511 readonly files from v1324. Manifest SHA256 `025d3f9e840d588aabd79963d435d09f1c76a6347524afb46bf4c474bd2b5af9`.

The stock journey still needs exact per-life GI2 settlement journaling, the canonical realm scene and marker/actor gating. The scene must refresh containing and cardinal adjacent owners across affected sections when a newly admitted block column changes frontier faces. Standard stock RPG continues using the original unrestricted native Aetherwilds mesher.

[v874 original mesh](../2026-12-12/v874-aetherwilds-anchor-equivalence.json) · [Native lifetime realm proof](business-v1324-temporal-realm-collision.md)
