#!/usr/bin/env bash
set -eu
run_source_control() {
 local test_script=$1
 shift
 RUN=review node "$test_script" warm "$@"
 RUN=review node "$test_script" cold "$@"
}
run_source_control s25.mjs 25
run_source_control s3.mjs 4 3
run_source_control s137.mjs 137 134 136
run_source_control s153.mjs 153
run_source_control s60.mjs 60
run_source_control s11.mjs 11
