# Stock echo selector cutoff trial

This native trial used the exact current stock eight-actor selection from receiving head `fac8c5fb3e6c7ee7d9a0a793fd23d76e146d03ab`. It cached only the farthest selected distance once the eight-entry list was full and updated it on a real insertion. The current radius, equal-distance order, selected actor and pose stream, spatial index, physics and historical events were preserved. The four paired 10,000-life control and candidate comparisons used the original canonical and dispersed fixtures under the same isolated Node runner. [Exact harness and raw outputs](business-v1315-stock-replay-scalar-cutoff-raw.tar.gz)

| Scenario | Control selector CPU | Candidate selector CPU | Control total replay CPU | Candidate total replay CPU |
| --- | ---: | ---: | ---: | ---: |
| Canonical, control first | 351.437 ms | 191.263 ms | 1,469.267 ms | 1,272.907 ms |
| Canonical, candidate first | 198.775 ms | 164.023 ms | 1,380.565 ms | 1,196.338 ms |
| Dispersed, control first | 224.344 ms | 172.315 ms | 1,362.413 ms | 1,167.755 ms |
| Dispersed, candidate first | 205.522 ms | 382.872 ms | 1,615.023 ms | 1,614.538 ms |

Every pair processed 670,000 events and 60,000 action outcomes over 700 bounded slices. The selected actor and pose digests matched inside each scenario. The final dispersed comparison regressed in selector CPU and wall time. The candidate is parked, and the canonical renderer remains unchanged. The benchmark used desktop native code and does not satisfy the iPhone performance requirement.
