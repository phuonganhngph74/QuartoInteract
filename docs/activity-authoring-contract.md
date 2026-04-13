# Activity Authoring Contract

This document defines the stable pre-Lua authoring contract for QuartoInteract activities.

## Goal

Before a Lua filter is introduced, authors may still write activity markup manually in QMD/HTML.
However, all activities must follow one stable contract so that:

- the frontend runtime can validate deck markup,
- the backend can resolve declarative activity definitions,
- future Lua filters can generate the same output consistently.

## Shared Manifest Contract

The source of truth for activity definitions is:

- `src/shared/authoring/activity-schema.ts`
- `generated/activity-manifest.json`

The current lecture manifest registers:

- `quiz_scope_01`
- `code_swap_01`
- `poll_confidence_01`

## Required deck-level markup

Every interactive activity root must provide:

- `data-qi-activity-id`
- `data-qi-activity-type`

The existing runtime-specific `data-activity-id` may remain for backward compatibility.

### Quiz root example

```html
<div
  class="qi-quiz"
  data-activity-id="quiz_scope_01"
  data-qi-activity-id="quiz_scope_01"
  data-qi-activity-type="quiz"
>
```

### Poll root example

```html
<div
  class="qi-poll"
  data-activity-id="poll_confidence_01"
  data-qi-activity-id="poll_confidence_01"
  data-qi-activity-type="poll"
>
```

### Code root example
```html
<div
  class="qi-code-editor"
  data-activity-id="code_swap_01"
  data-qi-activity-id="code_swap_01"
  data-qi-activity-type="code"
>
```

## Code Activity Contract

A declarative code activity definition must provide:

- `activityId`
- `title`
- `slideLabel`
- `prompt`
- `language`
- `starterFile`
- `harnessFile`
- `peerPreviewLimit`
- `timeoutMs`

## Frontend Validation

The lecture runtime validates rendered activity markup against the generated manifest via:

- `public/runtime/activity-contract-validation.ts`

Warnings are shown in the browser console when:

- a rendered activity is not present in the manifest,
- an activity type does not match the manifest,
- a manifest activity is missing from the rendered deck.

## Future Lua Filter

The future Lua filter must generate markup and metadata that conform exactly to this contract.

## Lua filter authoring layer

Authors no longer need to write full runtime HTML for each activity.
They now use:

- markdown-authored `quiz`
- markdown-authored `poll`
- file-based `code`

Examples:

```md
::: {.qi-quiz #quiz_scope title="Scope quiz" correct="A" slide-label="EP 1 · Quiz + Peer Instruction"}
Which statement about Java variable scope is correct?

- A local variable declared inside a block is only visible inside that block.
- A local variable declared inside a method is automatically visible in all classes.
- A method parameter can only be accessed after the method returns.
- A local variable stays visible in the next slide once declared.
:::

::: {.qi-code-author src="activities/code/swap/activity.json"}
:::

::: {.qi-poll #poll_confidence title="Confidence poll" slide-label="EP 3 · Confidence poll"}
How confident do you feel right now?

- I am still very unsure.
- I understand some parts.
- I could solve it with a little support.
- I am confident and could explain it to someone else.
:::
```

The Lua filter expands these author blocks into the stable runtime markup defined by this contract, then writes the lesson manifest consumed by the server and runtime.
