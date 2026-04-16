# Chapter 7 Results Summary

## Strong findings

- WebSocket role authorization worked as intended in all tested cases: student connections could not send teacher-only orchestration messages.
- Teacher authentication was enforced at the protocol boundary, with failed teacher login attempts rejected and closed before a session was established.
- Phase-gated submission checks were authoritative on the server side: quiz, poll, and code submissions were blocked correctly in `SHARE`, `DONE`, and `INACTIVE`.

## Moderate findings

- Selected Docker abuse probes provided evidence of effective restriction behavior for process abuse, infinite loops, root-path filesystem writes, and attempted outbound networking.
- Malformed first messages, unknown message types, and empty payloads were handled without crashing the server process.
- The local server remained stable after the security assessment and still responded successfully to `/api/lessons`.

## Weak or limited findings

- Oversized WebSocket payloads were accepted in the tested quiz-answer path, indicating that protocol-level payload-size limits are not yet enforced.
- A forged `activityId` was rejected for submission, but still created an INACTIVE activity entry in session state, which should be treated as a robustness weakness.
- Filesystem-write evidence was limited to a selected root-path probe and does not prove that every writable surface inside the execution container is protected.
