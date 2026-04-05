# Lua Filter Authoring

The current authoring workflow is file-based.

## Quiz

```md
::: {.qi-quiz-author src="activities/quiz/scope-variable.json"}
:::
```

## Poll

```md
::: {.qi-poll-author src="activities/poll/confidence.json"}
:::
```

## Code

```md
::: {.qi-code-author src="activities/code/swap/activity.json"}
:::
```

A code activity JSON may reference:

- `starterFile`
- `harnessFile`
- `timeoutMs`
- `peerPreviewLimit`

The harness file is copied into the sandbox and executed directly.
No placeholder expansion and no tests JSON are required in this simplified workflow.

During render, the Lua filter writes:

- `generated/activity-manifest.json`

The server and teacher dashboard then consume this manifest.
