# Chapter 7 Load-Test Command Log

Working directory for all commands:

```bash
/Users/ppa.nguyen0704/Documents/Uni/Fulda/BA/BA-Schreiben/QuartoInteract
```

## Tool and Server Checks

### Check k6 installation

```bash
command -v k6
```

Result:

```text
/opt/homebrew/bin/k6
```

### Check k6 version

```bash
k6 version
```

Result:

```text
k6 v1.7.1 (commit/devel, go1.26.1, darwin/arm64)
```

### Check local server before load tests

```bash
curl -i http://localhost:3000/api/lessons
```

Result:

```text
HTTP/1.1 200 OK
```

The server returned the lesson catalog including `lesson-01`, `lesson-02-arrays`, and `lesson-03-methods`.

## Average Load Test Preparation

### Syntax check for preparation script

```bash
node --check ch7-evidence/k6/prepare-average-load.mjs
```

Result: passed with exit code `0`.

### Syntax check for average-load k6 script

```bash
node --check ch7-evidence/k6/average-load.k6.js
```

Result: passed with exit code `0`.

### Prepare lesson state

```bash
node ch7-evidence/k6/prepare-average-load.mjs > ch7-evidence/k6/average-load-prep-run.log
```

Purpose:

- Reset lesson session state.
- Set `quiz_scope_variables`, `code_swap_01`, and `poll_confidence_swap` to `THINK`.
- Make student submissions valid during the load test.

Evidence:

```text
ch7-evidence/k6/average-load-prep-run.log
ch7-evidence/k6/average-load-prep.log
```

## Average Load Smoke Run

### Run short smoke check

```bash
VUS=2 DURATION=20s OUT_DIR=ch7-evidence/k6 k6 run ch7-evidence/k6/average-load.k6.js > ch7-evidence/k6/average-load-smoke-run.log
```

Purpose:

- Verify the k6 script works before the full lecture-scale run.
- Check that HTTP requests, WebSocket connection, quiz answer, code run, code submit, and poll answer all complete.

Key result:

```text
http_req_failed = 0
ws_session_success = 1
code_run_success = 1
code_submit_ack = 1
```

Evidence:

```text
ch7-evidence/k6/average-load-smoke-run.log
```

## Average Load Full Run

### Prepare lesson state again

```bash
node ch7-evidence/k6/prepare-average-load.mjs > ch7-evidence/k6/average-load-prep-run.log
```

Purpose:

- Reset state after the smoke run.
- Ensure the full run starts from the same controlled `THINK` state.

### Run 30 VU lecture-scale test

```bash
VUS=30 DURATION=3m OUT_DIR=ch7-evidence/k6 k6 run ch7-evidence/k6/average-load.k6.js > ch7-evidence/k6/average-load-run.log
```

Result:

```text
exit code = 99
completed iterations = 602
interrupted iterations = 0
threshold failure = code_run_success > 0.90 was not met
```

Key metrics:

```text
http_req_duration p50 = 0.8745 ms
http_req_duration p95 = 4.0393 ms
http_req_duration p99 = 13.3245 ms
ws_connecting p50 = 0.6028 ms
ws_connecting p95 = 15.6897 ms
ws_connecting p99 = 121.9101 ms
code_run_duration p50 = 3492 ms
code_run_duration p95 = 4601.75 ms
code_run_duration p99 = 4962.82 ms
code_submit_duration p50 = 3488 ms
code_submit_duration p95 = 4362.55 ms
code_submit_duration p99 = 4607.93 ms
http_req_failed = 0
ws_session_success = 1
code_run_success = 0.8173
code_submit_ack = 1
```

Evidence:

```text
ch7-evidence/k6/average-load-run.log
ch7-evidence/k6/average-load-summary.json
ch7-evidence/k6/average-load-metrics.csv
```

### Check server after average-load run

```bash
curl -i http://localhost:3000/api/lessons
```

Result:

```text
HTTP/1.1 200 OK
```

Interpretation:

The average-load test produced a threshold failure because `code_run_success` was below the configured target, but the server was still reachable after the run.

## Concurrent Code-Submission Stress Test Preparation

### Syntax check for stress script

```bash
node --check ch7-evidence/k6/code-submit-stress.k6.js
```

Result: passed with exit code `0`.

### Prepare lesson state

```bash
node ch7-evidence/k6/prepare-average-load.mjs > ch7-evidence/k6/code-submit-stress-prep-run.log
```

Purpose:

- Reset state.
- Set `code_swap_01` to `THINK`, so student `code_submit` messages are accepted by phase rules.

Evidence:

```text
ch7-evidence/k6/code-submit-stress-prep-run.log
```

## Concurrent Code-Submission Stress Smoke Run

### Run short stress smoke check

```bash
VUS=2 DURATION=20s OUT_DIR=ch7-evidence/k6 k6 run ch7-evidence/k6/code-submit-stress.k6.js > ch7-evidence/k6/code-submit-stress-smoke-run.log
```

Result:

```text
exit code = 0
stress_code_submit_success = 1
stress_code_submit_duration p95 = 3085.1 ms
```

Evidence:

```text
ch7-evidence/k6/code-submit-stress-smoke-run.log
```

## Concurrent Code-Submission Stress Full Run

### Prepare lesson state again

```bash
node ch7-evidence/k6/prepare-average-load.mjs > ch7-evidence/k6/code-submit-stress-prep-run.log
```

Purpose:

- Reset state after smoke run.
- Ensure the full stress run starts from controlled `THINK` state.

### Run 40 VU code-submission stress test

```bash
VUS=40 DURATION=2m MAX_SUBMIT_MS=15000 OUT_DIR=ch7-evidence/k6 k6 run ch7-evidence/k6/code-submit-stress.k6.js > ch7-evidence/k6/code-submit-stress-run.log
```

Result:

```text
exit code = 0
completed iterations = 4072
interrupted iterations = 0
```

Key metrics:

```text
stress_code_submit_duration avg = 4641.71 ms
stress_code_submit_duration p50 = 4614 ms
stress_code_submit_duration p95 = 5225.8 ms
stress_code_submit_duration p99 = 5848.12 ms
stress_code_submit_duration max = 5855 ms
stress_code_submit_success = 0.9477
end_to_end_ack_rate_all_iterations = 0.1692
websocket handshake check rate = 0.1785
client-side no-ack timeout count = 0
```

Evidence:

```text
ch7-evidence/k6/code-submit-stress-run.log
ch7-evidence/k6/code-submit-stress-summary.json
ch7-evidence/k6/code-submit-stress-metrics.csv
ch7-evidence/k6/code-submit-stress-derived-metrics.csv
```

### Check server after stress run

```bash
curl -i --max-time 5 http://localhost:3000/api/lessons > ch7-evidence/k6/code-submit-stress-post-health.txt 2>&1
```

Recorded result:

```text
curl: (7) Failed to connect to localhost port 3000 after 0 ms: Couldn't connect to server
exit_code=7
```

Evidence:

```text
ch7-evidence/k6/code-submit-stress-post-health.txt
```

Interpretation:

The stress run showed that Docker-backed code submission becomes a bottleneck under concurrent pressure. The measured submit acknowledgement latency was around 4.6-5.9 seconds, many WebSocket handshake checks failed, and the local server was not reachable immediately after the run.

## Breakpoint Test

### Restart server after stress collapse

```bash
npm run start
```

Result:

```text
QuartoInteract server listening on http://localhost:3000
WebSocket endpoint: ws://localhost:3000/ws
```

### Syntax check breakpoint runner

```bash
node --check ch7-evidence/k6/run-breakpoint-series.mjs
```

Result: passed with exit code `0`.

### Run breakpoint series

```bash
BREAKPOINT_VUS=10,20,30,40 BREAKPOINT_DURATION=30s MAX_SUBMIT_MS=15000 node ch7-evidence/k6/run-breakpoint-series.mjs > ch7-evidence/k6/breakpoint-run.log
```

Result:

```text
10 VUs: k6 exit 0, health OK, end-to-end ack rate 1, submit p95 3541.25 ms
20 VUs: k6 exit 0, health OK, end-to-end ack rate 1, submit p95 3431.55 ms
30 VUs: k6 exit 0, health OK, end-to-end ack rate 1, submit p95 4934 ms
40 VUs: k6 exit 99, health failed, end-to-end ack rate 0, handshake check rate 0.0146
```

Evidence:

```text
ch7-evidence/k6/breakpoint-run.log
ch7-evidence/k6/breakpoint-summary.json
ch7-evidence/k6/breakpoint-metrics.csv
ch7-evidence/k6/breakpoint-vus-10/
ch7-evidence/k6/breakpoint-vus-20/
ch7-evidence/k6/breakpoint-vus-30/
ch7-evidence/k6/breakpoint-vus-40/
```

### Check server after breakpoint

```bash
curl -i http://localhost:3000/api/lessons
```

Result:

```text
curl: (7) Failed to connect to localhost port 3000
```

Interpretation:

The approximate code-submission ceiling lies between `30` and `40` concurrent VUs in this local prototype setup.

## Broadcast Latency Test

### Restart server after breakpoint collapse

```bash
npm run start
```

Result:

```text
QuartoInteract server listening on http://localhost:3000
WebSocket endpoint: ws://localhost:3000/ws
```

### Syntax check broadcast script

```bash
node --check ch7-evidence/k6/broadcast-latency.mjs
```

Result: passed with exit code `0`.

### Run broadcast latency probe

```bash
STUDENTS=30 node ch7-evidence/k6/broadcast-latency.mjs > ch7-evidence/k6/broadcast-latency-run.log
```

Result:

```text
student_count = 30
delivered_count = 30
delivery_completeness = 1
p50_delay_ms = 1
p95_delay_ms = 2
p99_delay_ms = 2
max_delay_ms = 2
```

Evidence:

```text
ch7-evidence/k6/broadcast-latency-run.log
ch7-evidence/k6/broadcast-latency-results.json
ch7-evidence/k6/broadcast-latency-metrics.csv
```

### Check server after broadcast test

```bash
curl -i http://localhost:3000/api/lessons
```

Result:

```text
HTTP/1.1 200 OK
```

Interpretation:

Teacher-triggered quiz reveal broadcasting was delivered to all connected student clients with very low local propagation delay.

## Apdex Calculation

### Syntax check Apdex calculator

```bash
node --check ch7-evidence/k6/calculate-apdex.mjs
```

Result: passed with exit code `0`.

### Calculate Apdex

```bash
HTTP_APDEX_T=500 WS_APDEX_T=500 node ch7-evidence/k6/calculate-apdex.mjs > ch7-evidence/k6/apdex-run.log
```

Result:

```text
HTTP Apdex = 1.000, satisfied 1806 / 1806
WS connect Apdex = 1.000, satisfied 602 / 602
```

Evidence:

```text
ch7-evidence/k6/apdex-run.log
ch7-evidence/k6/apdex-results.json
ch7-evidence/k6/apdex-results.csv
```

Interpretation:

With `T = 500 ms`, HTTP request duration and WebSocket connection setup were both excellent in the average-load run. This Apdex calculation does not include Docker-backed code execution latency.
