# Exact public predecessor in desktop WebKit

This rehearsal uses v928 `384d84bc5fa73fd4f12181cbdda725ed935b9b07` and the exact public Veilreach corrective predecessor `9f4d86074f65a98d7bbbbf447a20805d2ddf5a6f`. The candidate manifest SHA-256 is `d3e302e4581f81cfff28fcfb324e3fc3f1247579c0df2ef7acf15053f265ae35`.

The nonpersistent desktop WebKit context must install the original 371-asset worker and navigate its exact shell through the same loopback origin. It then signs in through the existing test fixture and independently verifies the candidate’s 1,249-entry worker, the complete predecessor bank, the historical schema-1 and IndexedDB saves, the canonical update action and the offline v928 launch. The earlier persistent desktop attempts stopped before upgrading the public predecessor. This newer scope is unverified and physical iPhone Home Screen qualification remains open.

```sh
NODE_PATH=/workspace/scratch/mythwrought-tools/node_modules \
  WEBKIT_EXECUTABLE_PATH=/workspace/scratch/mythwrought-browser-cache/webkit-2248/pw_run.sh \
  MYTHWROUGHT_PREVIOUS_INSTALL=/workspace/scratch/mythwrought-public-upgrade-base \
  node tests/iphone-worker-recovery-browser.mjs --clean-predecessor --public-predecessor
```
