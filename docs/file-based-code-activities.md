# File-Based Code Activities

This document describes the simplified code-activity workflow.

## Goal

Instructors should not need to hardcode code exercises inside the server.

Instead, each code activity is defined by:

- one JSON config file
- one starter code file
- one harness file

## Activity JSON

A code activity JSON must provide:

- `activityId`
- `title`
- `slideLabel`
- `prompt`
- `language`
- `starterFile`
- `harnessFile`
- `timeoutMs`
- `peerPreviewLimit`

## Example structure

```text
src/slides/activities/code/swap/
├── activity.json
├── Starter.java
└── Harness.java
```

## Execution model

When a student submits code:

1. the server resolves the activity by `activityId`,
2. the server loads `Starter.java` and `Harness.java` from disk,
3. the student code is written to `Solution.java`,
4. the harness file is written to `Harness.java`,
5. both files are compiled and executed inside the sandbox.

The sandbox workflow remains unchanged.
Only the source of the harness file becomes configurable by path.
