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

## Authoring

### Quiz

```md
::: {.qi-quiz-author src="activities/quiz/scope.json"}
:::
```

### Poll

```md
::: {.qi-poll-author src="activities/poll/confidence.json"}
:::
```

### Code

```md
::: {.qi-code-author src="activities/code/swap/activity.json"}
:::
```

A code activity JSON provides:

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
