# Chapter 7 Results Summary

## Strong findings

- Automated verification produced a clean baseline before deeper evaluation: `npm test` passed `49/49` tests and `npm run test:smoke` passed `11/11` smoke tests. This supports the claim that core state logic and selected runtime flows were not already broken before manual, security, and load testing.
- Manual scenario evidence supports the main pedagogical workflow claims. Quiz reveal, code THINK/PAIR/SHARE, pinned shared artifacts, poll aggregation, and dashboard review were demonstrated through recorded procedures and screenshots.
- WebSocket role authorization worked as intended in all tested cases: student connections could not send teacher-only orchestration messages such as phase updates, timer updates, reveal updates, reset messages, pin updates, or peer-identity mode changes.
- Teacher authentication was enforced at the protocol boundary. Missing or wrong teacher credentials were rejected and the socket was closed before a teacher session was established; valid credentials produced the expected connection/state response.
- Phase-gated submission checks were authoritative on the server side. Quiz, poll, and code submissions were blocked correctly in `SHARE`, `DONE`, and `INACTIVE`, so the evaluation can claim that phase restrictions are not only UI-level locks.
- The 30 VU average-load run completed with `http_req_failed = 0`, `ws_session_success = 1`, and `code_submit_ack = 1`, indicating that core HTTP/WS coordination and submit acknowledgements remained stable under the selected lecture-scale workload.
- Broadcast propagation was strong in the local 30-client setting: a teacher-triggered quiz reveal reached `30/30` connected student clients with p95 and max delay of `2 ms`.

## Moderate findings

- Selected Docker abuse probes provided evidence of restriction behavior for process abuse, infinite loops, root-path filesystem writes, and attempted outbound networking. This should be written as selected technical evidence, not as a complete sandbox security proof.
- Input-validation tests showed that malformed first messages, unknown message types, and empty payloads were handled without crashing the server process. This supports prototype robustness, but not full protocol hardening.
- The local server remained stable after the security assessment and still responded successfully to `/api/lessons`, which is useful evidence that negative protocol tests did not leave the runtime in a visibly broken state.
- HTTP and WebSocket responsiveness were excellent in the average-load run: Apdex was `1.000` for both HTTP and WS connection setup with `T = 500 ms`. This is strong for transport responsiveness but only moderate overall because it excludes Docker code-execution latency.
- Average-load latency was dominated by Docker-backed code execution: `code_run_duration` p95 was approximately `4601.75 ms` and `code_submit_duration` p95 was approximately `4362.55 ms`.
- The concurrent code-submission stress test measured submit acknowledgement latency directly: average `4641.71 ms`, p95 `5225.8 ms`, and max `5855 ms` at `40 VUs` over `2m`.
- For the thesis scalability discussion, the strongest defensible claim is that the prototype identifies a clear code-execution bottleneck and provides concrete evidence for future architectural improvement, rather than proving production readiness for a full 120-student deployment.

## Weak or limited findings

- Oversized WebSocket payloads were accepted in the tested quiz-answer path, indicating that protocol-level payload-size limits are not yet enforced.
- A forged `activityId` was rejected for submission, but still created an INACTIVE activity entry in session state, which should be treated as a robustness weakness.
- Filesystem-write evidence was limited to a selected root-path probe and does not prove that every writable surface inside the execution container is protected.
- In the 30 VU average-load run, `code_run_success` was approximately `0.817`, below the configured `> 0.90` threshold; this should be reported as evidence of code-execution degradation rather than hidden.
- The 40 VU code-submission stress test showed severe degradation beyond the measured submit-latency path: only `17.85%` of WebSocket handshake checks passed, and the server was not reachable on port `3000` after the run.
- The breakpoint series placed the approximate ceiling for concurrent code-submission pressure between `30` and `40` VUs: `30 VUs` stayed reachable with p95 submit latency around `4934 ms`, while `40 VUs` caused connection-level collapse and server unreachability.
- All evaluation streams were run locally without real teachers/students, external network conditions, or expert test validation. This must be presented as a threat to validity rather than as a production-level evaluation.
- HTTP and WebSocket Apdex were both `1.000` with `T = 500 ms`, but this should not be generalized to code-execution responsiveness because Apdex was calculated only for HTTP request duration and WS connection setup.

## Improvement implications for a 120-student classroom

- The evaluation suggests that QuartoInteract is promising for a 120-student classroom when interactions are mostly lightweight orchestration events such as quiz phase changes, poll submissions, timer updates, dashboard aggregation, and broadcast reveal. The transport layer remained responsive in the 30 VU average-load test, and the broadcast test delivered a teacher-triggered reveal to all `30/30` connected student clients with p95 delay of `2 ms`.
- The current prototype should not be claimed to support 120 simultaneous code submissions. The measured breakpoint for concurrent code-submission pressure lies between `30` and `40` VUs: `30 VUs` remained reachable with p95 submit latency around `4934 ms`, while `40 VUs` caused connection-level collapse and server unreachability after the run.
- The main architectural reason is that `handleCodeSubmitMessage` awaits `codeExecutionService.runCode(...)` inline, and `CodeExecutionService` creates a temporary workspace and starts a fresh `docker run` process for each code execution. The implementation has Docker resource limits, but it does not yet have a bounded queue, worker pool, backpressure mechanism, or separate execution service.
- For a 120-student lecture, the most important improvement is to decouple WebSocket orchestration from code execution. The server should acknowledge a submission as `queued` immediately, process it asynchronously, and later push `running`, `completed`, `failed`, or `timeout` status updates to the student and teacher dashboard.
- A bounded execution queue should limit active Docker jobs to a safe number for the deployment machine, for example below the observed unstable range. With the current evidence, a conservative starting point would be to keep active code executions at or below roughly `25-30` concurrent jobs and let the remaining submissions wait in a visible queue.
- The Docker execution layer should become a worker service rather than a synchronous operation inside the main WebSocket server. This would allow horizontal scaling, clearer resource isolation, server recovery when workers fail, and independent tuning of CPU, memory, timeout, and worker-count settings.
- Container startup overhead is likely part of the bottleneck because each run spawns a fresh Docker container. Future work should evaluate pre-warmed worker containers, a persistent runner pool, or an external judge/execution service to reduce per-submission startup cost.
- For classroom use, the teacher workflow can also reduce burst pressure: submissions can be collected during THINK, then executed in controlled batches; the UI can show queue position and estimated wait time; and heavy code execution can be reserved for selected checkpoints instead of every keystroke or every student at the same second.
- The next evaluation should add metrics specifically for `queue_wait_duration`, `active_execution_count`, `execution_duration`, `timeout_count`, `worker_error_count`, and `submission_end_to_end_duration`. These metrics would make it possible to graph whether the improved architecture scales from `30` toward `120` students.
- Thesis wording should be careful: the current evidence supports a claim of stable lightweight lesson coordination and identifies the concrete bottleneck for code execution, but it does not yet prove full 120-student simultaneous code-submission scalability.

## Comparative successor resolution

- Strong successor claims are supported for explicit TPS phase orchestration, peer/share workflow support, student-visible shared artifacts, automated code-feedback via harness results, WebSocket role authorization, teacher authentication, and server-side phase gating.
- Partial successor claims are appropriate for sandbox security and load behavior: selected Docker restrictions were evidenced, but not exhaustively audited; 30 VU mixed load was usable for HTTP/WS coordination, but code execution degraded.
- CodeTrainer's own evaluation reports saturation beginning around 30 concurrent users and overload at 40-50 users; QuartoInteract improves mixed-workload coordination at 30 VUs, but its code-submission breakpoint still falls between 30 and 40 VUs.
- The comparison with CodeTrainer should be written as a nuanced successor analysis: QuartoInteract improves orchestration, collaboration mechanics, protocol evidence, broadcast measurement, and evaluation traceability, while local-only evaluation and concurrent code execution remain explicit shared limitations.
