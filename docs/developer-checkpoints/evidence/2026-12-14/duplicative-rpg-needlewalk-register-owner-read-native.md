# Original stock Register stance during settlement

The v1274 implementation `5ad1a5a4` presented the original Relay inscription action at its authenticated stance. The focused native test used the stock reader rule that ordinary interaction is unavailable during a pending lifetime transaction. The accepted tap reached the Register owner and returned `null` instead of the original inscription when the owner re-observed the stance under its own write lock.

The Register owner now asks the exact pending-request authority before reading the same grounded player through its settlement reader. The ordinary interaction path remains subject to the transaction gate. Its current-world, supported stance, physical source, UI, and sight requirements remain in effect. An old layout, another station, another ledger, a stale world, an open menu, and an unrelated stock Save were refused in the focused test. A simulated UI change during settlement left the receipt revision unchanged.

```text
node --test --test-concurrency=1 tests/duplicative-rpg-needlewalk-runtime.test.mjs
1 passed, 0 failed, 10.322 s
```

The harness recovered the authored Register and panel receipts, the original Spirit Level and its inspection, both scoped damage receipts, the genuine Warden result and the sealed prior life. It used authenticated staged positions, preserving the distinction from an installed journey through the Vault. Installed stock input and physical iPhone qualification remain open.
