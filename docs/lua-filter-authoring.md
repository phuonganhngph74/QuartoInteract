# Lua Filter Authoring

The current authoring workflow is mixed:

- `quiz` and `poll` are authored directly in markdown
- `code` remains file-based

## Quiz

```md
::: {.qi-quiz #quiz_scope title="Slide 8 · Scope quiz" correct="A" slide-label="EP 1 · Quiz + Peer Instruction"}
Which statement about Java variable scope is correct?

- A local variable declared inside a block is only visible inside that block.
- A local variable declared inside a method is automatically visible in all classes.
- A method parameter can only be accessed after the method returns.
- A local variable stays visible in the next slide once declared.
:::
```

Rules:

- the div must have class `.qi-quiz`
- it must provide `id`, `title`, `correct`, and `slide-label`
- the final block inside the div must be a bullet list
- all blocks before that bullet list become the prompt content

## Poll

```md
::: {.qi-poll #poll_confidence title="Confidence poll" slide-label="EP 3 · Confidence poll"}
How confident do you feel about the exercise right now?

- I am still very unsure.
- I understand some parts.
- I could solve it with a little support.
- I am confident and could explain it to someone else.
:::
```

Rules:

- the div must have class `.qi-poll`
- it must provide `id`, `title`, and `slide-label`
- the final block inside the div must be a bullet list
- all blocks before that bullet list become the prompt content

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

During render, the Lua filter writes:

- `generated/lessons/<lessonId>/activity-manifest.json`

The server, teacher dashboard, and lecture runtimes then consume this manifest.
