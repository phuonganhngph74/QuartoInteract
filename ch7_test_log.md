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
  `ch7-evidence/logs/baseline-npm-install.log`,
  `ch7-evidence/logs/baseline-render.log`,
  `ch7-evidence/logs/baseline-build.log`,
  `ch7-evidence/logs/baseline-start.log`
- Route verification output:
  `ch7-evidence/logs/baseline-root-route.txt`,
  `ch7-evidence/logs/baseline-student-route.txt`,
  `ch7-evidence/logs/baseline-teacher-route.txt`
- Screenshot of lesson picker: `ch7-evidence/screenshots/baseline-lesson-picker.png`
- Screenshot of server startup log: Not captured as an image; preserved as `ch7-evidence/logs/baseline-start.log`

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
  `ch7-evidence/logs/automated-npm-test.log`,
  `ch7-evidence/logs/automated-npm-test-smoke.log`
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

- Student screenshot: `ch7-evidence/screenshots/student-lecture-quiz-think-timer90s.png`, `ch7-evidence/screenshots/student-lecture-quiz-think-timer90s-submitted.png`, `ch7-evidence/screenshots/student-lecture-quiz-think-timer90s-revealed-done.png`
- Teacher dashboard screenshot: `ch7-evidence/screenshots/teacher-dashboard-submitted-answers.png`, `ch7-evidence/screenshots/teacher-dashboard-quiz-done-revealed.png`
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

- Student Pair screenshot: `ch7-evidence/screenshots/student-lecture-peer-solution.png`
- Student Share screenshot: `ch7-evidence/screenshots/student-lecture-code-activity-submit-think-phase-done.png`
- Teacher dashboard screenshot (code review mode): `ch7-evidence/screenshots/teacher-dashboard-pair-90s.png`, `ch7-evidence/screenshots/teacher-dashboard-share-pinned.png`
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

- Dashboard screenshot: `ch7-evidence/screenshots/teacher-dashboard-poll.png`
- Student screenshot if needed: `ch7-evidence/screenshots/student-lecture-poll-submitted-answ.png`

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
{"type":"activity_phase_update","payload":{"activityId":"quiz_scope_variables","activityType":"quiz","phase":"THINK"}}
```

#### Evidence

- Script file / terminal output:
- Saved logs:

#### Interpretation

State whether role enforcement is implemented at the server-side message boundary rather than only in the UI.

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

- Script / log path:
- Response snippets:

#### Interpretation

State whether teacher access is protected at the protocol level.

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

- Script / log path:
- Server console behavior:
- Did the process remain alive?

#### Interpretation

State whether malformed inputs are handled robustly enough for prototype scope.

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

- C4-1:
- C4-2:
- C4-3:
- C4-4:
- C4-5:

#### Evidence

- Student-side result screenshots:
- Dashboard-visible results if relevant:
- Server / Docker logs:

#### Interpretation

Explain which restrictions were confirmed by the selected abuse attempts and which hardening claims remain outside the scope of the test.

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

- Logs / payloads:
- Server response:

#### Interpretation

State whether phase rules are enforced at the server side and not merely through client locking.

---

## 6. Test Stream D — Load and Bottleneck Testing (k6)

### D.0 General load-test environment

**k6 version:**  
**Server command used:**  
**Reference lesson:**  
**Was the server restarted between scenarios?**  
**Any background load on machine?**  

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

- Executor:
- VU stages:
- Thresholds:
- Scenario duration:

#### Scenario description

Each VU simulates one student:

1. GET `/api/lessons`
2. WS connect
3. receive `state_sync`
4. submit quiz answer
5. run code
6. submit code
7. submit poll answer
8. disconnect

#### Expected result

- Lecture-scale session remains stable
- p95 values remain within acceptable prototype range
- No excessive error rate

#### Actual result

*

#### Metrics

| Metric                        | p50 | p95 | p99 | Notes |
| ----------------------------- | --: | --: | --: | ----- |
| `http_req_duration`           |     |     |     |       |
| `ws_connecting`               |     |     |     |       |
| custom `code_run_duration`    |     |     |     |       |
| custom `code_submit_duration` |     |     |     |       |
| `http_req_failed`             |   — |   — |   — |       |
| `ws_msgs_received`            |   — |   — |   — |       |

#### Evidence

- k6 output file:
- Summary screenshot:
- Exported JSON if any:

#### Interpretation

Explain whether the prototype appears plausible under lecture-scale mixed interaction.

---

### D.3 Stress test — concurrent code submissions

#### Configuration

- Stage 1:
- Stage 2:
- Stage 3:
- Stage 4:

#### Scenario description

Each VU connects and submits one code payload, then waits for the result.

#### Expected result

- Increased latency under concurrent submission load
- Possible queueing or slowdown due to Docker spawn overhead
- Goal: identify the onset of degradation

#### Actual result

*

#### Metrics

| Metric                  | Value | Notes |
| ----------------------- | ----- | ----- |
| success rate            |       |       |
| average submit duration |       |       |
| p95 submit duration     |       |       |
| max observed duration   |       |       |
| timeout count           |       |       |

#### Evidence

- k6 output:
- Logs if queueing/errors visible:

#### Interpretation

Explain whether Docker-backed execution becomes the dominant bottleneck under submission bursts.

---

### D.4 Breakpoint test

#### Configuration

- Start rate:
- Stages:
- Pre-allocated VUs:

#### Expected result

- System remains stable initially
- At higher arrival rates, one or more thresholds are violated
- Objective is not perfect success, but ceiling identification

#### Actual result

*

#### Metrics

| Stage | Target rate | Error rate | Key latency | Status |
| ----- | ----------: | ---------: | ----------: | ------ |
| 1     |             |            |             |        |
| 2     |             |            |             |        |
| 3     |             |            |             |        |
| 4     |             |            |             |        |

#### Evidence

- k6 output:
- Notes on failure point:

#### Interpretation

State the approximate ceiling and whether it appears to be dominated by message coordination, execution spawn overhead, or both.

---

### D.5 WebSocket broadcast test

#### Configuration

- Number of connected students:
- Event tested:
- Measurement method:

#### Expected result

- Teacher-triggered update reaches all connected students within acceptable time

#### Actual result

*

#### Metrics

| Metric                        | Value | Threshold / expectation     | Pass/Fail |
| ----------------------------- | ----- | --------------------------- | --------- |
| broadcast propagation delay   |       | `< 500 ms` or stated target |           |
| message delivery completeness |       | all clients should receive  |           |

#### Evidence

- Script path:
- Client logs:
- Screenshots / exported metrics:

#### Interpretation

Explain whether lesson-scoped broadcasting performs adequately under realistic class-size fan-out.

---

## 7. Apdex Calculation

### 7.1 Chosen threshold T

- HTTP threshold T =
- WS handshake threshold T =

### 7.2 Formula

Apdex_T = (Satisfied + 0.5 x Tolerating) / Total Samples

### 7.3 Recorded values

| Metric set | Satisfied | Tolerating | Frustrated | Total | Apdex |
| ---------- | --------: | ---------: | ---------: | ----: | ----: |
| HTTP       |           |            |            |       |       |
| WS connect |           |            |            |       |       |

### 7.4 Interpretation

Classify result as excellent / good / fair / poor / unacceptable if you use the standard Apdex interpretation.

---

## 8. Comparative Successor Resolution (Predecessor vs QuartoInteract)

### 8.1 Predecessor limitation resolution matrix

| Limitation | Predecessor state | QuartoInteract evidence | Status | Notes |
| ---------- | ----------------- | ----------------------- | ------ | ----- |
| L1         |                   |                         |        |       |
| L2         |                   |                         |        |       |
| L3         |                   |                         |        |       |
| L4         |                   |                         |        |       |

### 8.2 Interpretation

Explain briefly how the combined evidence from automated tests, scenarios, security checks, and load tests demonstrates successor-level improvement.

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

*
*
*

### Weak or ambiguous findings that need careful wording

*
*
*

### Limitations already visible during testing

*
*
*

### Evidence still missing

*
*
*

---

## 11. Final Reflection Before Writing

### What worked better than expected?

*

### What failed or degraded?

*

### What is clearly prototype-level only?

*

### What forms the bridge to Chapter 8 future work?

*
