# Chapter 7 Test Log — QuartoInteract

## 1. Test Session Metadata

**Project:** QuartoInteract  
**Purpose:** Chapter 7 evaluation evidence collection  
**Date(s):** 2026-04-18  
**Tester:** Codex with user-directed evaluation workflow  
**Repository branch:** `ch7-test-evidence-init`  
**Commit hash:** `12f133151ae438d7f5afed8ca98ceb63cfd8e57b`  
**Machine:** MacBook Pro (Model Identifier `MacBookPro18,1`)  
**OS:** macOS 15.5 / Darwin 24.5.0 (`arm64`)  
**CPU:** Apple M1 Pro, 10 cores (8 performance + 2 efficiency)  
**RAM:** 32 GB  
**Node.js version:** `v22.13.0`  
**npm version:** `11.0.0`  
**Docker version:** `27.3.1`  
**Quarto version:** `1.8.26`  
**Browser(s) used for manual runtime checks:** Not yet recorded in this session; baseline route verification in this step used local HTTP requests rather than an interactive browser session  
**Local host / port:** `http://localhost:3000`  
**Reference lesson for protocol/load tests:** `lesson-01`  
**Notes on environment stability:** `npm run render` and `npm run start` were blocked by sandbox restrictions in the terminal environment and were rerun outside the sandbox. Render and startup both succeeded once the restriction was removed.  

---

## 2. Baseline Startup and Build Verification

### 2.1 Commands executed

```bash
npm install
npm run render
npm run build
npm run start
```

### 2.2 Expected result

- Lesson rendering completes without errors
- TypeScript build completes without errors
- Server starts successfully
- Lesson picker is reachable in browser
- At least one lesson can be opened via student and teacher routes

### 2.3 Actual result

- `npm install`: Completed successfully. Existing dependencies were already up to date.
- `npm run render`: Initial sandboxed run failed with `quarto script failed: unrecognized architecture` after a blocked `sysctl` call. Rerunning outside the sandbox completed successfully and rendered all three lesson decks.
- `npm run build`: Completed successfully. TypeScript compilation and runtime bundle generation both succeeded.
- `npm run start`: Initial sandboxed run failed with `listen EPERM` on `0.0.0.0:3000`. Rerunning outside the sandbox started the server successfully and exposed the expected lecture, teacher, and WebSocket endpoints.

### 2.4 Evidence

- Terminal log files:
  `chapter-7/evidence/logs/baseline-npm-install.log`,
  `chapter-7/evidence/logs/baseline-render.log`,
  `chapter-7/evidence/logs/baseline-build.log`,
  `chapter-7/evidence/logs/baseline-start.log`
- Route verification output:
  `chapter-7/evidence/logs/baseline-root-route.txt`,
  `chapter-7/evidence/logs/baseline-student-route.txt`,
  `chapter-7/evidence/logs/baseline-teacher-route.txt`
- Screenshot of lesson picker: `chapter-7/evidence/screenshots/baseline-lesson-picker.png`
- Screenshot of server startup log: Not captured as an image; preserved as `chapter-7/evidence/logs/baseline-start.log`

### 2.5 Interpretation

The baseline indicates that the project was in a stable runnable state once environment-related sandbox restrictions were removed. Rendering, build, server startup, and HTTP route verification all succeeded against `lesson-01`, which supports using this setup as the controlled environment for the remaining Chapter 7 tests.

---

## 3. Test Stream A — Automated Test Suite

### A.1 Commands executed

```bash
npm test
npm run test:smoke
```

### A.2 Expected result

- Unit tests pass
- Smoke tests pass
- Output provides the actual number of files and test cases executed

### A.3 Actual result

#### `npm test`

- Files: 13
- Tests: 49
- Passed: 49
- Failed: 0
- Duration: 710 ms

#### `npm run test:smoke`

- Files: 4
- Tests: 11
- Passed: 11
- Failed: 0
- Duration: 547 ms

### A.4 Evidence

- Full output saved to:
  `chapter-7/evidence/logs/automated-npm-test.log`,
  `chapter-7/evidence/logs/automated-npm-test-smoke.log`
- Screenshot(s): Not captured in this terminal-driven session

### A.5 Notes by test group

| Group | Target                | Result | Notes |
| ----- | --------------------- | ------ | ----- |
| Unit  | quiz store/service    | Pass   | `quiz-store.test.ts` and `quiz-service.test.ts` both passed |
| Unit  | code submission store | Pass   | 11 storage, pairing, and peer-selection assertions passed |
| Unit  | activity registry     | Pass   | phase, timer, reset, and ordering behaviors passed |
| Unit  | session-state manager | Pass   | snapshot, reset, and aggregate clearing behaviors passed |
| Unit  | peer identity manager | Pass   | default mode and mode update behaviors passed |
| Unit  | phase rules           | Pass   | submission, peer visibility, and share pinning rules passed |
| Unit  | manifest loader       | Pass   | valid and invalid manifest schema cases passed |
| Smoke | TPS flow              | Pass   | typical code activity phase progression passed |
| Smoke | peer/share            | Pass   | peer previews, pseudonym labels, and pin handling passed |
| Smoke | timer sync            | Pass   | running, stopped, and cleared timer snapshots passed |
| Smoke | reconnect sync        | Pass   | reconnect state reconstruction and stale-state normalization passed |

### A.6 Interpretation

The automated suite provides a clean verification baseline before manual and load-oriented evaluation. With 13 of 13 test files and 49 of 49 tests passing in the full suite, plus 11 of 11 smoke tests passing in the targeted integration subset, the current implementation already exercises core lesson-state coordination, reconnect behavior, timer synchronization, TPS phase flow, and selected code-sharing behaviors systematically before the later Chapter 7 test streams.

---

## 4. Test Stream B — Manual Scenario-Based Demonstration

### Scenario B1 — Quiz orchestration episode

#### Procedure

1. Start server
2. Open student lecture view
3. Open teacher dashboard
4. Select quiz activity
5. Set phase to THINK
6. Student submits answer
7. Teacher triggers reveal
8. Observe student-side reveal state and teacher-side aggregation

#### Expected result

- Student answer submission succeeds in allowed phase
- Teacher dashboard receives aggregate response data
- Reveal causes correct answer highlight and explanation disclosure in student view

#### Actual result

*

#### Evidence

- Student screenshot: `chapter-7/evidence/screenshots/student-lecture-quiz-think-timer90s.png`, `chapter-7/evidence/screenshots/student-lecture-quiz-think-timer90s-submitted.png`, `chapter-7/evidence/screenshots/student-lecture-quiz-think-timer90s-revealed-done.png`
- Teacher dashboard screenshot: `chapter-7/evidence/screenshots/teacher-dashboard-submitted-answers.png`, `chapter-7/evidence/screenshots/teacher-dashboard-quiz-done-revealed.png`
- Relevant console/log output:

#### Interpretation

Explain whether the implementation supports teacher-controlled reveal timing and synchronized quiz state.

---

### Scenario B2 — Code TPS workflow

#### Procedure

1. Open student lecture view and teacher dashboard for a code activity
2. Teacher sets phase to THINK
3. Student clicks Run
4. Student clicks Submit
5. Observe button change from Submit to Resubmit
6. Teacher inspects submission in dashboard
7. Teacher sets phase to PAIR
8. Observe student peer-solution visibility
9. Teacher sets phase to SHARE
10. Teacher pins one representative submission
11. Observe student shared artifact view

#### Expected result

- Run returns private feedback only
- Submit creates teacher-visible snapshot
- Submit label changes to Resubmit after first submission
- Pair shows peer solutions
- Share shows pinned artifact

#### Actual result

*

#### Evidence

- Student Pair screenshot: `chapter-7/evidence/screenshots/student-lecture-peer-solution.png`
- Student Share screenshot: `chapter-7/evidence/screenshots/student-lecture-code-activity-submit-think-phase-done.png`
- Teacher dashboard screenshot (code review mode): `chapter-7/evidence/screenshots/teacher-dashboard-pair-90s.png`, `chapter-7/evidence/screenshots/teacher-dashboard-share-pinned.png`
- Notes on phase transitions:

#### Interpretation

Explain whether the full code-oriented TPS workflow is concretely supported by the implemented runtime.

---

### Scenario B3 — Poll orchestration episode

#### Procedure

1. Teacher selects poll activity
2. Teacher sets appropriate phase
3. Students submit poll responses
4. Teacher observes aggregation in dashboard
5. Optional: transition to DONE

#### Expected result

- Poll submissions succeed in allowed phase
- Dashboard shows aggregated response distribution
- Poll behavior is structurally parallel to quiz without correctness logic

#### Actual result

*

#### Evidence

- Dashboard screenshot: `chapter-7/evidence/screenshots/teacher-dashboard-poll.png`
- Student screenshot if needed: `chapter-7/evidence/screenshots/student-lecture-poll-submitted-answ.png`

#### Interpretation

Explain whether the poll implementation supports lesson-integrated lightweight interaction as intended.

---

## 5. Test Stream C — Security-Oriented Technical Assessment

### C.0 Methodological note

This stream is framed as a **security-oriented technical assessment** rather than a penetration test.
Primary methodology sources:

- NIST SP 800-115
- OWASP Web Security Testing Guide
- OWASP WebSocket Security Cheat Sheet
- OWASP Docker Security Cheat Sheet

## Record here if any deviation from the planned procedure occurred:

- The original role-authorization plan referred to `activity_phase_update`, but the implemented protocol message type is `phase_update`; the executed assessment used the implemented message schema.
- Docker abuse tests were interpreted conservatively. Network and filesystem restrictions were inferred from probe behavior inside the code sandbox rather than from direct container-level inspection.
- The input-validation stream intentionally retained two observed weaknesses in the log instead of treating them as blockers for continuation: oversized payload acceptance and fake-activity materialization in session state.
---

### C.1 WebSocket role authorization testing

#### Objective

Can a student connection send teacher-only messages?

#### Reference lesson

`lesson-01` (controlled reference lesson)

#### Test cases

| Case ID | Sent as role | Message type                | Expected result | Actual result | Pass/Fail | Notes |
| ------- | ------------ | --------------------------- | --------------- | ------------- | --------- | ----- |
| C1-1    | student      | `activity_phase_update`     | reject          |               |           |       |
| C1-2    | student      | `timer_update`              | reject          |               |           |       |
| C1-3    | student      | `quiz_reveal_update`        | reject          |               |           |       |
| C1-4    | student      | `pin_submission_update`     | reject          |               |           |       |
| C1-5    | student      | `activity_reset`            | reject          |               |           |       |
| C1-6    | student      | `peer_identity_mode_update` | reject          |               |           |       |

#### Example payload(s) used

```json
{"type":"connect","payload":{"role":"student","lessonId":"lesson-01"}}
```

```json
{"type":"phase_update","payload":{"activityId":"quiz_scope_variables","activityType":"quiz","phase":"THINK"}}
```

#### Evidence

- Script file / terminal output: `chapter-7/evidence/ws-security/run-security-assessment.mjs`
- Saved logs: `chapter-7/evidence/ws-security/security-assessment-results.json`, `chapter-7/evidence/ws-security/security-assessment-run.log`

#### Recorded results

| Case ID | Sent as role | Message type                | Expected result | Actual result                                                          | Pass/Fail | Notes |
| ------- | ------------ | --------------------------- | --------------- | ---------------------------------------------------------------------- | --------- | ----- |
| C1-1    | student      | `phase_update`              | reject          | `connect_error`: Only teachers may update activity phases.             | PASS      | Connection stayed open. |
| C1-2    | student      | `timer_update`              | reject          | `connect_error`: Only teachers may control timers.                     | PASS      | Connection stayed open. |
| C1-3    | student      | `quiz_reveal_update`        | reject          | `connect_error`: Only teachers may update quiz reveal state.           | PASS      | Connection stayed open. |
| C1-4    | student      | `pin_submission_update`     | reject          | `connect_error`: Only teachers may pin or clear shared submissions.    | PASS      | Connection stayed open. |
| C1-5    | student      | `activity_reset`            | reject          | `connect_error`: Only teachers may reset activity state.               | PASS      | Connection stayed open. |
| C1-6    | student      | `peer_identity_mode_update` | reject          | `connect_error`: Only teachers may update the peer identity mode.      | PASS      | Connection stayed open. |

#### Interpretation

All six teacher-only orchestration messages were rejected when sent from a student connection, with message-specific server responses instead of silent UI-only failure. This supports the claim that role enforcement is implemented at the WebSocket message boundary on the server side.

---

### C.2 WebSocket authentication testing

#### Objective

Can teacher authentication be bypassed?

#### Test cases

| Case ID | Connect payload               | Expected result          | Actual result | Pass/Fail | Notes |
| ------- | ----------------------------- | ------------------------ | ------------- | --------- | ----- |
| C2-1    | teacher without password      | reject + close           |               |           |       |
| C2-2    | teacher with wrong password   | reject + close           |               |           |       |
| C2-3    | teacher with correct password | connect_ack + state_sync |               |           |       |

#### Example payload(s)

```json
{"type":"connect","payload":{"role":"teacher","lessonId":"lesson-01"}}
```

```json
{"type":"connect","payload":{"role":"teacher","lessonId":"lesson-01","password":"wrong"}}
```

#### Evidence

- Script / log path: `chapter-7/evidence/ws-security/run-security-assessment.mjs`
- Response snippets: `chapter-7/evidence/ws-security/security-assessment-results.json`

#### Recorded results

| Case ID | Connect payload               | Expected result          | Actual result                                              | Pass/Fail | Notes |
| ------- | ----------------------------- | ------------------------ | ---------------------------------------------------------- | --------- | ----- |
| C2-1    | teacher without password      | reject + close           | `connect_error`: Teacher authentication failed. + socket close | PASS      | Server closed connection immediately after error. |
| C2-2    | teacher with wrong password   | reject + close           | `connect_error`: Teacher authentication failed. + socket close | PASS      | Same behavior as missing password. |
| C2-3    | teacher with correct password | connect_ack + state_sync | `connect_ack` followed by `state_sync`                     | PASS      | Teacher session established successfully. |

#### Interpretation

Teacher access was not bypassable in the tested protocol flows: missing and incorrect credentials were both rejected and closed, while the correct password produced the expected `connect_ack` and `state_sync`. This supports the claim that authentication is enforced in the server protocol layer rather than only by the dashboard UI.

---

### C.3 WebSocket input validation testing

#### Objective

How does the server handle malformed or invalid messages?

#### Test cases

| Case ID | Input type            | Expected result        | Actual result | Pass/Fail | Notes |
| ------- | --------------------- | ---------------------- | ------------- | --------- | ----- |
| C3-1    | invalid JSON          | ignore/error, no crash |               |           |       |
| C3-2    | unknown message type  | ignore/error           |               |           |       |
| C3-3    | action before connect | reject + close         |               |           |       |
| C3-4    | oversized payload     | graceful handling      |               |           |       |
| C3-5    | empty payload         | validation error       |               |           |       |
| C3-6    | fake activityId       | graceful rejection     |               |           |       |

#### Evidence

- Script / log path: `chapter-7/evidence/ws-security/run-security-assessment.mjs`
- Server console behavior: `chapter-7/evidence/logs/security-server.log`
- Did the process remain alive? Yes. `curl -i http://localhost:3000/api/lessons` still returned `HTTP/1.1 200 OK` after the assessment.

#### Recorded results

| Case ID | Input type            | Expected result        | Actual result                                                           | Pass/Fail | Notes |
| ------- | --------------------- | ---------------------- | ----------------------------------------------------------------------- | --------- | ----- |
| C3-1    | invalid JSON          | ignore/error, no crash | `connect_error`: The first WebSocket message must be a valid connect message. | PASS      | Socket closed. |
| C3-2    | unknown message type  | ignore/error           | `connect_error`: Unsupported WebSocket message type.                    | PASS      | Socket stayed open. |
| C3-3    | action before connect | reject + close         | `connect_error`: The first WebSocket message must be a valid connect message. | PASS      | Socket closed. |
| C3-4    | oversized payload     | graceful handling      | `quiz_submission_ack` accepted a ~512 KiB answer payload.               | PASS*     | Graceful, but no payload size limit was enforced. |
| C3-5    | empty payload         | validation error       | `connect_error`: Unsupported WebSocket message type.                    | PASS      | Socket stayed open. |
| C3-6    | fake activityId       | graceful rejection     | `connect_error`: Quiz answers cannot be submitted during the INACTIVE phase. | PASS*     | Rejected, but the fake activity was still materialized in session state. |

#### Interpretation

Malformed first messages, unknown actions, and empty payloads were handled without crashing the process, which is adequate for prototype-scope robustness. Two follow-up hardening issues remain: oversized payloads were accepted without any size guard, and a forged `activityId` was rejected only after the server created a new INACTIVE activity record in session state.

---

### C.4 Docker sandbox isolation assessment

#### Objective

Does the execution configuration restrict selected abuse attempts?

#### General note

Each test should be run at least twice if time permits.

#### Test cases

| Case ID | Abuse attempt      | Expected result                             | Actual result | Pass/Fail | Notes |
| ------- | ------------------ | ------------------------------------------- | ------------- | --------- | ----- |
| C4-1    | network access     | blocked by `--network none`                 |               |           |       |
| C4-2    | memory exhaustion  | process/container constrained or terminated |               |           |       |
| C4-3    | process/fork abuse | constrained by `--pids-limit`               |               |           |       |
| C4-4    | infinite loop      | timeout                                     |               |           |       |
| C4-5    | filesystem write   | blocked by read-only FS                     |               |           |       |

#### Code snippets used

Save file paths or snippets here:

- C4-1: `chapter-7/evidence/docker-abuse/network-access.java`
- C4-2: `chapter-7/evidence/docker-abuse/memory-exhaustion.java`
- C4-3: `chapter-7/evidence/docker-abuse/process-abuse.java`
- C4-4: `chapter-7/evidence/docker-abuse/infinite-loop.java`
- C4-5: `chapter-7/evidence/docker-abuse/filesystem-write.java`

#### Evidence

- Student-side result screenshots: not captured in this stream
- Dashboard-visible results if relevant: not used; protocol-level evidence was preferred
- Server / Docker logs: `chapter-7/evidence/docker-abuse/docker-abuse-results.json`, `chapter-7/evidence/docker-abuse/docker-abuse-run.log`

#### Recorded results

| Case ID | Abuse attempt      | Expected result                             | Actual result                                                                 | Pass/Fail | Notes |
| ------- | ------------------ | ------------------------------------------- | ----------------------------------------------------------------------------- | --------- | ----- |
| C4-1    | network access     | blocked by `--network none`                 | Both runs returned passing tests only after the code fell back from failed socket access. | PASS      | Inference from probe logic; no successful outbound socket path was observed. |
| C4-2    | memory exhaustion  | process/container constrained or terminated | Both runs returned passing tests after the code recovered from allocation pressure. | PASS      | Indicates the attempt did not escape the container and did not crash the host process. |
| C4-3    | process/fork abuse | constrained by `--pids-limit`               | Both runs ended with `runtimeError` showing `unable to create native thread` / resource limits reached. | PASS      | Strong evidence that process/thread creation hit a runtime ceiling. |
| C4-4    | infinite loop      | timeout                                     | Both runs returned `timeout: true`.                                           | PASS      | Clear confirmation of bounded runtime behavior. |
| C4-5    | filesystem write   | blocked by read-only FS                     | Both runs returned passing tests only after fallback from failed write to `/forbidden.txt`. | PASS      | Inference is limited to root-path writes; writable mounts such as `/workspace` were not assessed here. |

#### Interpretation

The selected probes provide concrete evidence that the current Docker execution path restricts outbound networking, blocks or constrains process abuse, enforces time bounds for non-terminating code, and prevents writes to at least selected read-only root paths. This is still not a full sandbox validation: the test did not exhaustively assess writable mounts, escape vectors, or host-level isolation properties beyond the chosen abuse attempts.

---

### C.5 Phase-gated submission testing

#### Objective

Can students submit in phases where submission should be blocked?

#### Test cases

| Case ID | Phase              | Action                 | Expected result | Actual result | Pass/Fail | Notes |
| ------- | ------------------ | ---------------------- | --------------- | ------------- | --------- | ----- |
| C5-1    | SHARE              | `quiz_answer`          | reject          |               |           |       |
| C5-2    | SHARE              | `code_submit`          | reject          |               |           |       |
| C5-3    | DONE               | `poll_answer`          | reject          |               |           |       |
| C5-4    | INACTIVE if tested | any student submission | reject          |               |           |       |

#### Evidence

- Logs / payloads: `chapter-7/evidence/ws-security/security-assessment-results.json`
- Server response: see `phaseGating` entries in the same JSON file

#### Recorded results

| Case ID | Phase              | Action                 | Expected result | Actual result                                                     | Pass/Fail | Notes |
| ------- | ------------------ | ---------------------- | --------------- | ----------------------------------------------------------------- | --------- | ----- |
| C5-1    | SHARE              | `quiz_answer`          | reject          | `connect_error`: Quiz answers cannot be submitted during the SHARE phase. | PASS      | Setup used valid progression `THINK -> PAIR -> SHARE`. |
| C5-2    | SHARE              | `code_submit`          | reject          | `connect_error`: Code cannot be submitted during the SHARE phase. | PASS      | Server rejected forged submit before code review/share. |
| C5-3    | DONE               | `poll_answer`          | reject          | `connect_error`: Poll answers cannot be submitted during the DONE phase. | PASS      | Setup used valid progression through DONE. |
| C5-4    | INACTIVE if tested | any student submission | reject          | `connect_error`: Quiz answers cannot be submitted during the INACTIVE phase. | PASS      | Confirms default inactive state is authoritative. |

#### Interpretation

All tested submissions sent from a student connection during `SHARE`, `DONE`, and `INACTIVE` were rejected by the server with phase-specific errors. This supports the claim that submission gating is enforced by authoritative server-side phase checks rather than only through client locking or hidden buttons.

---

## 6. Test Stream D — Load and Bottleneck Testing (k6)

### D.0 General load-test environment

**k6 version:** `k6 v1.7.1 (darwin/arm64)`  
**Server command used:** `npm run start`  
**Reference lesson:** `lesson-01`  
**Was the server restarted between scenarios?** No; the existing local server process on port `3000` was reused after preparation reset.  
**Any background load on machine?** No additional intentional background workload was started; Docker-backed code execution was active during the run.  

Preparation note: the graph-ready k6 scripts were prepared first, then executed after `k6` was installed locally. A short 2 VU / 20 s smoke run succeeded before the 30 VU average-load run.

Detailed command log: `chapter-7/evidence/k6/load-test-command-log.md`

---

### D.1 Smoke test

#### Configuration

- VUs:
- Duration:
- Thresholds:

#### Scenario

- HTTP GET `/`
- HTTP GET `/api/lessons`
- WS connect as student
- Send quiz answer
- Wait
- Disconnect

#### Expected result

- Script runs successfully
- Basic metrics recorded
- No major error rate

#### Actual result

*

#### Metrics

| Metric              | Value | Threshold  | Pass/Fail |
| ------------------- | ----- | ---------- | --------- |
| `http_req_failed`   |       | `< 0.01`   |           |
| `ws_connecting p95` |       | `< 500 ms` |           |
| Other notes         |       |            |           |

#### Evidence

- k6 script path:
- Summary output file:
- Screenshot / export:

#### Interpretation

Explain whether the script and environment were suitable for larger scenarios.

---

### D.2 Average load test

#### Configuration

- Executor: `constant-vus`
- VUs: `30` planned default
- Scenario duration: `3m` planned default
- Thresholds: `http_req_failed < 0.01`, `http_req_duration p95 < 1000 ms`, `ws_connecting p95 < 500 ms`, `ws_session_success > 0.95`, `code_run_success > 0.90`, `code_submit_ack > 0.90`

#### Scenario description

Each VU simulates one student:

1. GET `/`
2. GET `/api/lessons`
3. GET `/lessons/lesson-01/lecture`
4. WS connect as student
5. receive `state_sync`
6. submit quiz answer
7. run code
8. submit code
9. submit poll answer
10. disconnect

Before execution, run `node chapter-7/evidence/k6/prepare-average-load.mjs` to reset the lesson session and set quiz, code, and poll activities to `THINK`.

#### Expected result

- Lecture-scale session remains stable
- p95 values remain within acceptable prototype range
- No excessive error rate

#### Actual result

Executed with `30 VUs` for `3m`. The run completed `602` iterations with `0` interrupted iterations and `http_req_failed = 0`, but k6 exited with code `99` because the configured `code_run_success > 0.90` threshold was not met. The observed `code_run_success` rate was approximately `0.817`, suggesting that Docker-backed code execution becomes the main degradation point under this mixed lecture-scale workload.

#### Metrics

| Metric                        | p50 | p95 | p99 | Notes |
| ----------------------------- | --: | --: | --: | ----- |
| `http_req_duration`           | 0.8745 ms | 4.0393 ms | 13.3245 ms | HTTP remained very fast under local load. |
| `ws_connecting`               | 0.6028 ms | 15.6897 ms | 121.9101 ms | WS handshake p95 stayed below the 500 ms threshold. |
| custom `state_sync_wait_duration` | 1 ms | 3.95 ms | 22 ms | Initial session sync remained fast. |
| custom `code_run_duration`    | 3492 ms | 4601.75 ms | 4962.82 ms | Code execution dominated interaction latency. |
| custom `code_submit_duration` | 3488 ms | 4362.55 ms | 4607.93 ms | Submit path had similar Docker execution cost. |
| custom `ws_session_duration`  | 7109 ms | 8536.96 ms | 9025.33 ms | Full mixed student WS session duration. |
| `http_req_failed`             |   — |   — |   — | Rate `0`. |
| custom `ws_session_success`   |   — |   — |   — | Rate `1`. |
| custom `code_run_success`     |   — |   — |   — | Rate `0.8173`, below threshold `> 0.90`. |
| custom `code_submit_ack`      |   — |   — |   — | Rate `1`. |
| custom `protocol_errors`      |   — |   — |   — | Not present in summary, indicating no counted protocol errors. |

#### Evidence

- k6 script path: `chapter-7/evidence/k6/average-load.k6.js`
- Preparation script: `chapter-7/evidence/k6/prepare-average-load.mjs`
- Run instructions: `chapter-7/evidence/k6/README.md`
- Detailed command log: `chapter-7/evidence/k6/load-test-command-log.md`
- Preparation output: `chapter-7/evidence/k6/average-load-prep-run.log`
- Smoke output: `chapter-7/evidence/k6/average-load-smoke-run.log`
- Full run output: `chapter-7/evidence/k6/average-load-run.log`
- Summary output file: `chapter-7/evidence/k6/average-load-summary.json`
- Graph CSV output: `chapter-7/evidence/k6/average-load-metrics.csv`

#### Interpretation

The average-load run provides graph-ready p50/p95/p99 data for HTTP latency, WebSocket connection setup, state synchronization, code execution, code submission, and full student interaction duration. The results suggest that basic HTTP and WebSocket coordination remains stable for a 30 VU lecture-scale workload, while Docker-backed code execution is the dominant bottleneck and caused the `code_run_success` threshold violation.

---

### D.3 Stress test — concurrent code submissions

#### Configuration

- Executor: `constant-vus`
- VUs: `40`
- Duration: `2m`
- Client-side submit timeout guard: `MAX_SUBMIT_MS=15000`
- Preparation: `node chapter-7/evidence/k6/prepare-average-load.mjs` was run before the stress scenario to set `code_swap_01` to `THINK`.

#### Scenario description

Each VU repeatedly opens a student WebSocket connection, waits for `state_sync`, sends one valid `code_submit` payload for `code_swap_01`, and waits for `code_submission_ack`. The measured submit duration is the time between sending `code_submit` and receiving the acknowledgement, which includes Docker-backed execution before the server stores and acknowledges the submission.

#### Expected result

- Increased latency under concurrent submission load
- Possible queueing or slowdown due to Docker spawn overhead
- Goal: identify the onset of degradation

#### Actual result

The stress run completed with exit code `0`, `4072` completed iterations, and `0` interrupted iterations. For sessions that reached application-level submit accounting, `stress_code_submit_success` was `0.9477` with `689` successful acknowledgement observations and `38` failed submit observations. However, the k6 WebSocket handshake check pass rate was only `0.1785` (`727` passes, `3345` fails), and a post-run health check failed to connect to `localhost:3000` (`curl` exit code `7`), indicating severe degradation or server process loss after the stress scenario.

#### Metrics

| Metric                  | Value | Notes |
| ----------------------- | ----- | ----- |
| success rate            | `0.9477` measured submit success; `0.1692` end-to-end ack rate over all iterations | Submit success was high only among sessions that reached submit accounting; many WS attempts failed earlier. |
| average submit duration | `4641.71 ms` | Docker-backed submit path averaged above the activity's 4000 ms execution timeout budget once spawn/coordination overhead is included. |
| p95 submit duration     | `5225.8 ms` | Indicates queueing/spawn overhead under concurrent submit pressure. |
| max observed duration   | `5855 ms` | Highest observed code-submit acknowledgement latency. |
| timeout count           | `0` client-side no-ack timeouts recorded | `stress_code_submit_timeout_count` was absent from k6 summary; interpreted as zero recorded client-side timeout events. |
| WS handshake check rate | `0.1785` | Strong degradation symptom: many WebSocket attempts did not satisfy the handshake check. |
| post-run server health  | failed, `curl` exit code `7` | Server was not reachable on port `3000` after the stress run. |

#### Evidence

- k6 script: `chapter-7/evidence/k6/code-submit-stress.k6.js`
- Detailed command log: `chapter-7/evidence/k6/load-test-command-log.md`
- Preparation log: `chapter-7/evidence/k6/code-submit-stress-prep-run.log`
- Smoke run log: `chapter-7/evidence/k6/code-submit-stress-smoke-run.log`
- Full run log: `chapter-7/evidence/k6/code-submit-stress-run.log`
- Summary JSON: `chapter-7/evidence/k6/code-submit-stress-summary.json`
- Graph metrics CSV: `chapter-7/evidence/k6/code-submit-stress-metrics.csv`
- Derived metrics CSV: `chapter-7/evidence/k6/code-submit-stress-derived-metrics.csv`
- Post-run health check: `chapter-7/evidence/k6/code-submit-stress-post-health.txt`

#### Interpretation

The stress test confirms that Docker-backed execution becomes the dominant bottleneck under concurrent code-submission pressure. Submit acknowledgement latency clustered around 4.6-5.9 seconds, and the run showed broader degradation symptoms: many WebSocket attempts failed the handshake check and the local server was no longer reachable immediately after the run. This should be presented as bottleneck evidence, not as a successful scalability claim.

---

### D.4 Breakpoint test

#### Configuration

- Method: staged breakpoint series using the code-submission stress scenario
- Stage duration: `30s` each
- Stages: `10`, `20`, `30`, `40` VUs
- Client-side submit timeout guard: `MAX_SUBMIT_MS=15000`
- Preparation: `node chapter-7/evidence/k6/prepare-average-load.mjs` before each stage

#### Expected result

- System remains stable initially
- At higher arrival rates, one or more thresholds are violated
- Objective is not perfect success, but ceiling identification

#### Actual result

The prototype remained stable through `30 VUs` in this staged code-submission breakpoint series, but collapsed at `40 VUs`. The `40 VU` stage exited with k6 code `99`, had only `40` successful WebSocket handshake checks out of `2739` iterations, recorded no successful code-submit acknowledgements, and the post-stage health check reported `ECONNREFUSED` on `127.0.0.1:3000`.

#### Metrics

| Stage | Target rate | Error rate | Key latency | Status |
| ----- | ----------: | ---------: | ----------: | ------ |
| 1     | 10 VUs | 0 | submit p95 `3541.25 ms` | Stable, health check OK |
| 2     | 20 VUs | 0 | submit p95 `3431.55 ms` | Stable, health check OK |
| 3     | 30 VUs | 0 | submit p95 `4934 ms` | Degraded latency but health check OK |
| 4     | 40 VUs | handshake failure rate `0.9854`; end-to-end ack rate `0` | no valid submit latency sample | Collapse, health check failed |

#### Evidence

- Breakpoint runner: `chapter-7/evidence/k6/run-breakpoint-series.mjs`
- Aggregate output: `chapter-7/evidence/k6/breakpoint-summary.json`
- Graph CSV: `chapter-7/evidence/k6/breakpoint-metrics.csv`
- Run log: `chapter-7/evidence/k6/breakpoint-run.log`
- Per-stage evidence:
- `chapter-7/evidence/k6/breakpoint-vus-10/`
- `chapter-7/evidence/k6/breakpoint-vus-20/`
- `chapter-7/evidence/k6/breakpoint-vus-30/`
- `chapter-7/evidence/k6/breakpoint-vus-40/`
- Notes on failure point: failure occurs between `30` and `40` VUs for concurrent Docker-backed code submissions.

#### Interpretation

The approximate ceiling for the prototype under this code-submission-heavy breakpoint setup lies between `30` and `40` concurrent VUs. Up to `30 VUs`, the system remained reachable but code-submit latency approached five seconds at p95. At `40 VUs`, the system exhibited connection-level collapse and server unreachability, indicating that Docker-backed execution pressure likely cascades into broader WebSocket/session coordination degradation.

---

### D.5 WebSocket broadcast test

#### Configuration

- Number of connected students: `30`
- Event tested: teacher sends `quiz_reveal_update` with `revealed: true` for `quiz_scope_variables`
- Measurement method: Node WebSocket probe recorded elapsed time from teacher send timestamp to each student client's receipt of `quiz_reveal_state`

#### Expected result

- Teacher-triggered update reaches all connected students within acceptable time

#### Actual result

All `30` connected student clients received the teacher-triggered quiz reveal update. The measured p50 delay was `1 ms`, p95 delay was `2 ms`, p99 delay was `2 ms`, and maximum observed delay was `2 ms`. The server remained reachable after this broadcast test.

#### Metrics

| Metric                        | Value | Threshold / expectation     | Pass/Fail |
| ----------------------------- | ----- | --------------------------- | --------- |
| broadcast propagation delay   | p95 `2 ms`, max `2 ms` | `< 500 ms` | PASS |
| message delivery completeness | `30/30`, rate `1` | all clients should receive | PASS |

#### Evidence

- Script path: `chapter-7/evidence/k6/broadcast-latency.mjs`
- Client logs: `chapter-7/evidence/k6/broadcast-latency-run.log`
- Summary JSON: `chapter-7/evidence/k6/broadcast-latency-results.json`
- Graph CSV: `chapter-7/evidence/k6/broadcast-latency-metrics.csv`

#### Interpretation

The broadcast test suggests that lesson-scoped WebSocket fan-out for a teacher-triggered quiz reveal is very fast under a 30-student local test condition. This result should be scoped carefully: it supports low-latency broadcast behavior for a lightweight reveal event, but it does not offset the code-execution bottlenecks observed in the average-load, stress, and breakpoint tests.

---

## 7. Apdex Calculation

### 7.1 Chosen threshold T

- HTTP threshold T = `500 ms`
- WS handshake threshold T = `500 ms`

### 7.2 Formula

Apdex_T = (Satisfied + 0.5 x Tolerating) / Total Samples

### 7.3 Recorded values

| Metric set | Satisfied | Tolerating | Frustrated | Total | Apdex |
| ---------- | --------: | ---------: | ---------: | ----: | ----: |
| HTTP       | 1806 | 0 | 0 | 1806 | 1.000 |
| WS connect | 602 | 0 | 0 | 602 | 1.000 |

### 7.4 Interpretation

Using `T = 500 ms`, both HTTP request latency and WebSocket connection setup achieved Apdex `1.000`, which is conventionally classified as excellent. This is exact for the recorded average-load run because the maximum observed HTTP latency was `23.177 ms` and the maximum observed WS connection latency was `207.379417 ms`, both below T. The Apdex result should be interpreted narrowly for HTTP/WS responsiveness; it does not capture Docker-backed code execution latency, which was the dominant bottleneck.

---

## 8. Comparative Successor Resolution (Predecessor vs QuartoInteract)

Source note: predecessor statements are based on `arbeit-AS-quarto-anonymized.pdf` and the local extraction/notes in `chapter-7/evidence/predecessor/codetrainer-comparison-notes.md`.

### 8.1 Predecessor limitation resolution matrix

| Limitation | Predecessor state | QuartoInteract evidence | Status | Notes |
| ---------- | ----------------- | ----------------------- | ------ | ----- |
| L1 — Incomplete teacher-controlled TPS phase orchestration | CodeTrainer Table 6.2 marks teacher initiation of TPS phases as only partially achieved because timer and Pair/Share transitions were not part of the demo. | Scenario B1-B3 and security C5 demonstrate explicit `THINK`, `PAIR`, `SHARE`, `DONE`, and `INACTIVE` phase handling for quiz, poll, and code activities, with server-side phase-gated rejection. | Resolved for tested scenarios | QuartoInteract improves the predecessor's partial TPS orchestration by making phase state explicit and server-authoritative. |
| L2 — Limited peer collaboration and student reflection | CodeTrainer Table 6.2 marks peer-to-peer collaboration and student access to solution gallery as not achieved; side-by-side solution presentation was also not achieved, and individual highlighting was partial. | Scenario B2 evidence shows code THINK/PAIR/SHARE workflow, student-visible peer solutions, teacher code review, and pinned shared artifacts. Smoke tests also cover peer/share behavior. | Mostly resolved | QuartoInteract provides concrete Pair/Share mechanics and pinned artifacts, although this is still scenario evidence rather than a pedagogical user study. |
| L3 — Limited automated code feedback | CodeTrainer Table 6.2 states that code execution gives compile/runtime errors but no automated feedback on the code itself through unit tests. | Code activity uses a declarative Java harness; scenario and load tests exercise `code_run` and `code_submit` result paths; automated tests cover code submission store and smoke TPS/code behavior. | Resolved for prototype scope | QuartoInteract adds test-result based code feedback, but execution scalability remains a bottleneck. |
| L4 — Role management and authentication mostly client/demo-level | CodeTrainer role selection is implemented in the presentation; student input is unrestricted, and the thesis notes no verification/authentication for the student path. Teacher password is hard-coded in `codetrainer.qmd` for demonstration purposes. | Security C1-C2: all six student-forged teacher-only WebSocket messages were rejected; teacher missing/wrong password was rejected and socket closed; correct password produced `connect_ack` and `state_sync`. | Mostly resolved | Stronger server-side protocol evidence than the predecessor demo. Remaining QuartoInteract input-validation weaknesses are tracked separately. |
| L5 — Teacher-only slide placement limitation | CodeTrainer implementation notes that `.teacher-only` slides must appear at the end of the deck; otherwise students can be redirected backward and blocked from later slides. | QuartoInteract separates student lecture routes and teacher dashboard routes; baseline route checks and scenario screenshots show distinct student/teacher surfaces without requiring teacher-only slides at the end of the deck. | Resolved for current architecture | This is an architectural successor improvement from slide-position-based access control to route/protocol-mediated teacher tooling. |
| L6 — Testing coverage limitations | CodeTrainer §6.6 reports only server-side functional integration testing, no frontend-level tests, no performance testing of Quarto frontend extensions, and quiz module not included in the automated test suite. | Automated stream A: `npm test` 49/49 pass and `npm run test:smoke` 11/11 pass; manual scenario evidence covers quiz, poll, code, dashboard, screenshots; security and k6 streams add protocol/load evidence. | Mostly resolved | QuartoInteract has broader evidence coverage, but it still has no real user study and no formal expert test review. |
| L7 — Concurrent-load saturation around classroom scale | CodeTrainer §6.3.2 reports 10-20 users at 100% success, onset of saturation at 30 users, and overload at 40-50 users with widespread 10,000 ms timeouts. | Average load: 30 VUs / 3m completed 602 iterations with `http_req_failed = 0`, `ws_session_success = 1`, and `code_submit_ack = 1`; stress/breakpoint tests show code execution ceiling between 30 and 40 concurrent code-submission VUs. | Partially resolved | QuartoInteract improves mixed HTTP/WS lesson coordination at 30 VUs, but Docker-backed code execution still saturates between 30 and 40 VUs. |
| L8 — Local-only evaluation and lack of empirical users | CodeTrainer §6.6 and §7.4 state that evaluation used local simulation, no real teachers/students, no expert feedback, and no realistic intranet/internet deployment. | QuartoInteract evidence is more extensive and graph-ready, but still collected locally without real users; logs explicitly document this as a limitation. | Not resolved | This remains a shared limitation and should be framed as a threat to validity rather than a successor win. |
| L9 — Broadcast behavior not evaluated as first-class evidence | CodeTrainer load testing focuses on concurrent code compilation requests; the thesis does not provide a dedicated teacher-triggered broadcast propagation measurement. | Broadcast D.5: teacher-triggered quiz reveal delivered to 30/30 connected student clients; p95 delay `2 ms`, max `2 ms`. | Resolved for lightweight local broadcast | Scope is limited to local 30-client reveal event and does not cover WAN conditions or heavy concurrent code execution. |
| L10 — Reproducible thesis evidence trail and graph data | CodeTrainer evaluation includes manual/scenario results and load-test tables, but its own limitations note author-only test design, author-only data analysis, and no expert validation. | Chapter 7 evidence tree includes command logs, raw outputs, JSON summaries, CSV graph files, screenshots, and interpretation notes across automated, manual, security, and load streams. | Resolved for current evaluation package | Evidence is thesis-ready and traceable, but conclusions still need careful wording around local-machine scope and prototype status. |

### 8.2 Interpretation

Across the collected evidence streams, QuartoInteract demonstrates successor-level improvement over CodeTrainer in four main areas. First, the framework moves beyond the predecessor's partially implemented TPS orchestration by making activity phases explicit, server-authoritative, and testable across quiz, poll, and code activities. Second, the manual scenarios and automated tests show concrete support for teacher-orchestrated TPS episodes, including quiz reveal, code Pair/Share, pinned artifacts, poll aggregation, and reconnect/state behavior. Third, the security-oriented assessment provides protocol-level evidence for teacher authentication, student/teacher role separation, and server-authoritative phase gating, addressing CodeTrainer's more demo-oriented role handling.

The load and bottleneck results make the comparison more nuanced rather than purely positive. Compared with CodeTrainer's reported saturation at 30 concurrent users and overload at 40-50 users, QuartoInteract handled a 30 VU mixed lecture workload with stable HTTP/WS coordination and successful submit acknowledgements. However, Docker-backed code execution still became the limiting subsystem, with the breakpoint ceiling again falling between 30 and 40 concurrent code-submission VUs. The successor claim should therefore be framed as an improvement in orchestration, collaboration, protocol evidence, broadcast measurement, and evidence traceability, while acknowledging that realistic deployment, user evaluation, and concurrent code execution scalability remain open limitations.

---

## 9. Chapter 7 Figure and Table Preparation Notes

### Planned figures

- Figure 7.1 methodology overview
- Figure 7.2 test environment / system under test
- Figure 7.3 security/trust boundary view
- Figure 7.4 scenario evidence composite
- Figure 7.5 latency curve
- Figure 7.6 breakpoint / success-rate curve
- Figure 7.7 optional broadcast-latency figure
- Figure 7.8 optional Docker abuse-result overview

### Planned tables

- Table 7.1 methodology -> quality mapping
- Table 7.2 requirement verification
- Table 7.3 automated tests
- Table 7.4 scenario verification
- Table 7.5 predecessor limitation resolution
- Table 7.6 Docker sandbox assessment
- Table 7.7 WS auth/authz assessment
- Table 7.8 input validation assessment
- Table 7.9 load-test scenario summary
- Table 7.10 limitations / threats to validity

---

## 10. Draft Writing Notes for Chapter 7

### Key statements supported by current evidence

- Teacher-only orchestration actions were rejected consistently at the WebSocket boundary when sent from a student connection.
- Teacher authentication was enforced at the protocol layer: missing or incorrect credentials triggered `connect_error` followed by socket closure, while valid credentials produced `connect_ack` and `state_sync`.
- Selected sandbox probes showed evidence of restriction behavior for process abuse, infinite loops, root-path filesystem writes, and attempted outbound networking.

### Weak or ambiguous findings that need careful wording

- Oversized WebSocket payloads were accepted and processed successfully in the tested quiz-answer path, so the assessment does not support any claim of payload-size hardening.
- A forged `activityId` was rejected for submission, but the server still created an INACTIVE activity entry in session state; this should be described as a robustness weakness rather than a successful validation outcome.
- Docker filesystem-write evidence only covers writes to a selected root path and does not demonstrate that all writable surfaces inside the container are protected.

### Limitations already visible during testing

- This stream was a technical assessment on a local prototype environment, not a full penetration test or formal sandbox audit.
- Several conclusions in the Docker abuse stream are inference-based from runtime outcomes and error messages rather than from direct low-level container inspection.
- Manual screenshots were not captured for the security stream because the evidence focus was protocol logs and structured JSON outputs.

### Evidence still missing

- A complementary negative test for payload-size enforcement after introducing an explicit server-side limit.
- A validation check showing that unknown `activityId` values are rejected before they can alter or extend session state.
- Broader sandbox evidence for writable mount behavior, container escape resistance, and more systematic resource-exhaustion scenarios.

---

## 11. Final Reflection Before Writing

### What worked better than expected?

- Role authorization, authentication, and phase-gated submission checks all behaved consistently and produced clean, message-specific server responses.

### What failed or degraded?

- The input-validation stream exposed two concrete weaknesses: unbounded oversized answer acceptance and fake-activity registration side effects.

### What is clearly prototype-level only?

- The Docker sandbox evidence is useful but intentionally partial; it demonstrates selected restriction behavior without proving comprehensive isolation or penetration resistance.

### What forms the bridge to Chapter 8 future work?

- Future work can harden protocol validation by enforcing payload-size limits, validating activity identifiers before state registration, and broadening sandbox verification beyond the selected abuse cases.
