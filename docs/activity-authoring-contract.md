# Activity Authoring Contract

This document defines the stable pre-Lua authoring contract for QuartoInteract activities.

## Goal

Before a Lua filter is introduced, authors may still write activity markup manually in QMD/HTML.
However, all activities must follow one stable contract so that:

- the frontend runtime can validate deck markup,
- the backend can resolve declarative activity definitions,
- future Lua filters can generate the same output consistently.

## Shared Catalog

The source of truth for activity definitions is:

- `src/shared/activity-contract.ts`
- `src/shared/activity-catalog.ts`

The current lecture catalog registers:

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
- `starterTemplate`
- `peerPreviewLimit`
- `evaluation.className`
- `evaluation.methodName`
- `evaluation.timeoutMs`
- `evaluation.tests[]`

## Frontend Validation

The lecture runtime validates rendered activity markup against the shared catalog via:

- `public/runtime/activity-contract-validation.ts`

Warnings are shown in the browser console when:

- a rendered activity is not present in the shared catalog,
- an activity type does not match the catalog,
- a catalog activity is missing from the rendered deck.

## Future Lua Filter

The future Lua filter must generate markup and metadata that conform exactly to this contract.

## Lua filter authoring layer

After Batch 18, authors no longer need to write the full runtime HTML structure manually for each activity.
Instead, they may use short authoring blocks such as:

```md
::: {.qi-quiz-author activity-id="quiz_scope_01"}
:::
::: {.qi-code-author activity-id="code_swap_01"}
:::
::: {.qi-poll-author activity-id="poll_confidence_01"}
:::
```

The Lua filter expands these author blocks into the stable runtime markup defined by this contract.
Therefore, the contract remains unchanged; the authoring ergonomics improve.
