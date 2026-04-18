# Chapter 7 k6 Load-Test Evidence

This folder contains starter scripts for collecting graph-ready lecture-scale load-test metrics.

## Average Load Test

The average-load test simulates a normal class-sized lesson session with HTTP page/catalog requests plus one WebSocket student interaction loop:

- connect as student
- receive `state_sync`
- submit quiz answer
- run code
- submit code
- submit poll answer
- disconnect

Before running the k6 test, prepare the reference lesson so quiz, code, and poll activities are all in `THINK` phase:

```bash
node chapter-7/evidence/k6/prepare-average-load.mjs
```

Then run the k6 scenario:

```bash
VUS=30 DURATION=3m k6 run chapter-7/evidence/k6/average-load.k6.js
```

Optional environment variables:

- `BASE_URL`: defaults to `http://127.0.0.1:3000`
- `WS_URL`: defaults to `ws://127.0.0.1:3000/ws`
- `LESSON_ID`: defaults to `lesson-01`
- `VUS`: defaults to `30`
- `DURATION`: defaults to `3m`
- `OUT_DIR`: defaults to `chapter-7/evidence/k6`

## Graph-Ready Outputs

The k6 script writes:

- `average-load-summary.json`: full k6 summary
- `average-load-metrics.csv`: compact metrics table for graphing

Key metrics for Chapter 7:

- `http_req_duration`: p50, p95, p99 HTTP latency
- `ws_connecting`: p50, p95, p99 WebSocket handshake latency
- `http_req_failed`: HTTP error rate
- `code_run_duration`: end-to-end time from `code_run` send to `code_result`
- `code_submit_duration`: end-to-end time from `code_submit` send to `code_submission_ack`
- `ws_session_duration`: full simulated student WebSocket session duration
- `ws_session_success`, `code_run_success`, `code_submit_ack`: success rates
- `protocol_errors`: protocol-level error responses observed by clients

## Suggested Thesis Use

Use `average-load-metrics.csv` for tables and `average-load-summary.json` for detailed graph data. The recommended first lecture-scale configuration is `30 VUs` for `3m` on the same local machine used for the other Chapter 7 evidence.

## Concurrent Code-Submission Stress Test

The code-submission stress test isolates the Docker-backed submission path. It repeatedly opens a student WebSocket session, waits for `state_sync`, sends one `code_submit`, and measures the time until `code_submission_ack`.

Prepare the lesson first:

```bash
node chapter-7/evidence/k6/prepare-average-load.mjs
```

Run a short smoke check:

```bash
VUS=2 DURATION=20s k6 run chapter-7/evidence/k6/code-submit-stress.k6.js
```

Run the stress test:

```bash
VUS=40 DURATION=2m MAX_SUBMIT_MS=15000 k6 run chapter-7/evidence/k6/code-submit-stress.k6.js
```

The script writes:

- `code-submit-stress-summary.json`
- `code-submit-stress-metrics.csv`

Key metrics:

- `stress_code_submit_duration`: end-to-end duration from `code_submit` send to `code_submission_ack`
- `stress_code_submit_success`: acknowledgement success rate
- `stress_code_submit_timeout_count`: client-side no-ack timeout count
- `stress_protocol_errors`: server `connect_error` count
- `ws_connecting`: WebSocket handshake latency
