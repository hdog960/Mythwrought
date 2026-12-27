# Fernmantle Staggered Companion Arcade · Site B · q1261

Detached candidate for root review at bf7acb6c7a9e2ab123b943195e8e662315b1fc78. The site A receipt is linked in native/prior.json. Only B ran here.
The raw stock shop receipt is in shop/job-ready-receipt.json. The installed original report is shop/report.json. The separate controlled cow debit and recovery are in feeding/feed-report.json.
The installed shop captured the exterior in the original warm session.
Inspect the original source-exterior images against shop/source-visual-report.json. Automated full-envelope and drawn-owner checks passed. Direct image review remains with root.
The independentSourceHandoff helper expects a material-workshop receipt with separate cold ledger and workday files. This shop runner records direct byte equality during cold startup and emits matching digests with workdays.json. This package retains the raw shop format and uses verifyReviewedGeneralStoreJob.
Private cache deltas are evidence only. No catalog admission, queue change or pool credit is requested by this archive.

From a detached #638 checkout, set B to this extracted directory and run

    (cd "$B" && sha256sum -c --quiet SHA256SUMS)
    node "$B/verify-b.mjs" --verify "$B"
