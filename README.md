# QuartoInteract

QuartoInteract is a Quarto + Reveal.js lecture framework for programming education with lesson-scoped interactive activities, a teacher dashboard, a teacher lecture-slide mode, and sandboxed Java code execution.

## Project Structure

Each lesson is a self-contained package:

```text
src/lessons/<lessonId>/
├── lesson.json
├── lecture.qmd
└── activities/
    ├── quiz/
    ├── poll/
    └── code/
```

Example:

```text
src/lessons/lesson-01/
├── lesson.json
├── lecture.qmd
└── activities/
    ├── quiz/
    │   └── scope.json
    ├── poll/
    │   └── confidence.json
    └── code/
        └── swap/
            ├── activity.json
            ├── Starter.java
            └── Harness.java
```

## Instructor Authoring

Instructor-facing authoring is now split into two paths:

- `quiz` and `poll` are written directly in `lecture.qmd` with markdown
- `code` stays file-based in `activities/code/.../activity.json`

### Quiz in Markdown

````md
::: {.qi-quiz #quiz_scope_variables title="Slide 8 · Scope quiz" correct="A" slide-label="EP 1 · Quiz + Peer Instruction"}
Which statement about Java variable scope is correct?

```java
for (int i = 0; i < 3; i++) {
  int x = i;
}
System.out.println(x);
```

- It does not compile because `x` is out of scope.
- It prints `0`.
- It prints `3`.
- It throws a runtime exception.
:::
````

What the instructor must provide for a markdown quiz:

- `#...` or `id="..."`: stable activity id
- `title="..."`: teacher-facing title
- `correct="A"`: correct option letter
- `slide-label="..."`: short dashboard label
- normal markdown prompt content
- a final bullet list of answer choices

You can use normal Quarto markdown in the prompt:

- paragraphs
- inline code
- fenced code blocks
- emphasis and lists

### Poll in Markdown

```md
::: {.qi-poll #poll_confidence title="Confidence poll" slide-label="EP 3 · Confidence poll"}
How confident do you feel right now?

- I am still very unsure.
- I understand some parts.
- I could solve it with a bit of support.
- I feel confident and could explain it to someone else.
:::
```

What the instructor must provide for a markdown poll:

- `#...` or `id="..."`: stable activity id
- `title="..."`: teacher-facing title
- `slide-label="..."`: short dashboard label
- normal markdown prompt content
- a final bullet list of poll options

### Code Activity

```md
::: {.qi-code-author src="activities/code/swap/activity.json"}
:::
```

A code activity JSON still provides:

- `activityId`
- `title`
- `slideLabel`
- `prompt`
- `language`
- `starterFile`
- `harnessFile`
- `timeoutMs`
- `peerPreviewLimit`

The harness file is copied directly into the sandbox and executed with the submitted student code.

### Recommended Instructor Workflow

1. Add normal teaching slides to `lecture.qmd`.
2. Insert `quiz` and `poll` directly in markdown.
3. Keep `code` activities in `activities/code/...`.
4. Run `npm run render`.
5. Run `npm run dev`.
6. Open `http://localhost:3000` and launch the student lecture, teacher slide, and teacher dashboard.

## Routes

The main instructor entry point is:

```text
http://localhost:3000
```

This opens the lesson picker page. Each lesson card provides links for the student lecture, teacher slide, and teacher dashboard.

Student lecture:

```text
/lessons/<lessonId>/lecture
```

Teacher lecture slide:

```text
/lessons/<lessonId>/lecture-slide
```

Teacher dashboard:

```text
/lessons/<lessonId>/teacher
```

## Render and Run

Render all lessons:

```bash
npm run render
```

Start development server:

```bash
npm run dev
```

Recommended instructor flow:

1. Run `npm run render`.
2. Run `npm run dev`.
3. Open `http://localhost:3000`.
4. Choose the lesson you want to teach.
5. Open the student lecture, teacher slide, and teacher dashboard from the lesson card.

## Generated Manifest

During render, the Lua filter writes:

```text
generated/lessons/<lessonId>/activity-manifest.json
```

This manifest is used by:

- the server-side execution layer
- the teacher dashboard
- lesson-aware runtime validation

## Code Execution Flow

1. A student submits code for an activity.
2. The server resolves the lesson manifest by `lessonId`.
3. The server reads the code activity definition by `activityId`.
4. The server loads `Starter.java` and `Harness.java`.
5. The student code is written as `Solution.java`.
6. `Solution.java` and `Harness.java` are compiled in Docker.
7. `Harness.java` executes tests and prints structured output.
8. The server parses that output and returns structured feedback.

## Teacher Slide Mode

Teacher lecture-slide mode is designed as a presentation route that follows the lecture deck with teacher-only companion slides:

- quiz stays essentially unchanged
- poll gets a teacher-only chart slide
- code gets a teacher-only pinned-submission slide
- pair phase remains student-focused

Students do not see teacher-only companion slides.
