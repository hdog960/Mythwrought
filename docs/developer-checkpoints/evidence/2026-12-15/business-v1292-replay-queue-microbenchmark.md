# Duplicative RPG native queue check

A scratch candidate with a four-child heap and cached life identity reproduced all 670,000 complete event tuples in the same order as the existing queue under the generated published 10,000-life schedule. The output digest is `07dd9390cf93397c83b1ddd411875612e929a65b5b86a7f84584e4d2266fbcc7`. Six alternating pairs gave medians of 116.528 ms current and 112.629 ms candidate wall time, with three slower candidate CPU samples and two slower candidate wall samples. The measured effect is small relative to run-to-run variation. The existing queue remains in use.

These timings cover the native priority queue operation under a generated schedule. The installed replay backlog, archive growth, memory, frame time and physical iPhone remain separately qualified. [Alternate source, baseline, measurement runner and exact output](business-v1292-replay-exact-queue-microbenchmark.tar.gz)
