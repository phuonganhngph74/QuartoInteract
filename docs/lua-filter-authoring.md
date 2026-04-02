# Lua Filter Authoring

After Batch 18, activity authoring supports both inline JSON and file-based JSON.

## Quiz

### File-based

```md
::: {.qi-quiz-author src="activities/quiz/scope-variables.json"}
:::
```

### Inline

```md
::: {.qi-quiz-author authoring="inline"}
```json
{
  "activityId": "quiz_inline_example",
  "title": "Inline quiz",
  "slideLabel": "Inline example",
  "prompt": "Which statement is correct?",
  "revealMode": "teacher_controlled",
  "options": [
    { "value": "A", "label": "Option A" },
    { "value": "B", "label": "Option B" }
  ]
}
```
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

The code activity JSON may reference:

- `starterFile`
- `harnessFile`
- `testsFile`

All three are resolved relative to the code activity JSON file.

## Generated manifest

During render, the Lua filter writes:

- `generated/activity-manifest.json`

The server execution layer and the teacher dashboard then consume this manifest.
