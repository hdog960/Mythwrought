# Scoped Desert renderer timing

The checkpoint 1336 hosted staged job reached the Desert screenshot and then failed the warm-frame assertion. Its log did not include the individual intervals. Native and landscape completed in the same hosted run. [Exact staged job](https://github.com/hdog960/Mythwrought/actions/runs/49811103813/job/153480302093)

On exact sealed v1307, one local Chromium SwiftShader run covered Desert at 932×430 with the existing stock staged rendering harness. All 19 callbacks were visible and focused with 25 loaded chunks and zero pending. Sixteen of 18 intervals met the existing window of at most 1,000 ms. The valid intervals had p95 of 699.9 ms. The normal overview, focus, scenery removal and reopen checks passed with exact retained profile bytes. This evidences the local Desert scope. The earlier hosted sample remains separately refused. [Individual callbacks](business-v1307-desert-local-warm-sample.json) · [Scoped report and visuals](business-v1307-desert-local-warm-evidence.tar.gz)

The hosted test now preserves visibility, focus, renderer frame count, chunks and mesh vertices for the same 19 callbacks when the existing assertion fails. It keeps the 12-interval and 1,000-millisecond requirements, screenshot order, removal check and reopen check.
