# QuartoInteract

QuartoInteract is a Quarto + Reveal.js lecture framework for synchronous programming education. It combines lesson-scoped interactive activities, a teacher dashboard, a teacher slide mode, and sandboxed Java code execution.

## Current Project State

The repository currently contains:

- multiple lesson packages under `src/lessons`
- Quarto-authored Reveal.js lecture decks
- markdown-authored `quiz` and `poll` activities
- file-based `code` activities with Java starter and harness files
- an Express + WebSocket backend for live classroom coordination
- a Docker-based Java runner for code execution
- Chapter 7 evaluation artifacts for tests, security checks, and load tests

The active render pipeline is defined in [_quarto.yml](/Users/ppa.nguyen0704/Documents/Uni/Fulda/BA/BA-Schreiben/QuartoInteract/_quarto.yml) and renders `src/lessons/**/lecture.qmd` into `_output`.

## Repository Overview

Main folders:

- `src/lessons`: lesson content, metadata, activity files, and lesson-local generated manifests
- `server`: Express server, WebSocket handlers, session state, and code execution services
- `public`: frontend runtime entries, teacher dashboard UI, and static pages
- `src/shared`: shared TypeScript contracts used by server and frontend
- `docs`: Lua filter and authoring/reference notes
- `docker/java-runner`: Docker image and runner script for sandboxed Java execution
- `scripts`: build helpers such as the runtime bundler
- `generated`: generated manifests at project root
- `_output`: Quarto render output
- `dist`: compiled server output and bundled browser runtime
- `chapter-7/evidence`: security, load-test, screenshot, and evaluation outputs

Quick repo tree:

```text
.
├── _quarto.yml
├── chapter-7/
├── docker/
├── docs/
├── public/
├── scripts/
├── server/
├── src/
│   ├── frontend/
│   ├── lessons/
│   ├── shared/
│   └── slides/
├── package.json
└── README.md
```

## Lesson Structure

Each lesson lives under `src/lessons/<lessonId>/`.

Current lesson structure in this repo looks like:

```text
src/lessons/lesson-01/
├── activities/
│   └── code/
│       └── swap/
│           ├── activity.json
│           ├── Harness.java
│           └── Starter.java
├── generated/
│   └── lessons/
│       └── lesson-01/
│           └── activity-manifest.json
├── lecture.qmd
├── lecture_files/
└── lesson.json
```

Important note:

- `quiz` and `poll` are currently authored inline in `lecture.qmd`
- `code` activities remain file-based in `activities/code/...`
- some older lesson folders may still contain `activities/quiz` or `activities/poll` directories, but the current recommended workflow is markdown authoring for those activity types

## Current Authoring Model

The current authoring model is:

- `quiz`: markdown-authored in `lecture.qmd`
- `poll`: markdown-authored in `lecture.qmd`
- `code`: file-based via `activity.json`, `Starter.java`, and `Harness.java`

Example from [src/lessons/lesson-01/lecture.qmd](/Users/ppa.nguyen0704/Documents/Uni/Fulda/BA/BA-Schreiben/QuartoInteract/src/lessons/lesson-01/lecture.qmd):

````md
## Scope quiz

::: {.qi-quiz #quiz_scope_variables title="Slide 8 · Scope quiz" correct="A" slide-label="EP 1 · Quiz + Peer Instruction"}
Which statement about Java variable scope is correct?

- A local variable declared inside a block is only visible inside that block.
- A local variable declared inside a method is automatically visible in all classes.
- A method parameter can only be accessed after the method returns.
- A local variable stays visible in the next slide once declared.
:::

## Swap exercise

::: {.qi-code-author src="activities/code/swap/activity.json"}
:::

## Confidence poll

::: {.qi-poll #poll_confidence_swap title="Slide 22 · Confidence poll" slide-label="EP 3 · Confidence poll"}
How confident do you feel about the swap exercise right now?

- I am still very unsure.
- I understand parts of it, but I am not confident yet.
- I could solve it with a little support.
- I am confident and could explain it to someone else.
:::
````

### Quiz

A markdown quiz block must provide:

- a stable id such as `#quiz_scope_variables`
- `title="..."`
- `correct="A"` style correct option marker
- `slide-label="..."`
- prompt content
- a final bullet list of answer options

### Poll

A markdown poll block must provide:

- a stable id such as `#poll_confidence_swap`
- `title="..."`
- `slide-label="..."`
- prompt content
- a final bullet list of answer options

### Code Activity

A code activity block references an external JSON file:

```md
::: {.qi-code-author src="activities/code/swap/activity.json"}
:::
```

The corresponding JSON currently contains fields like:

- `activityId`
- `title`
- `slideLabel`
- `prompt`
- `language`
- `starterFile`
- `harnessFile`
- `timeoutMs`
- `peerPreviewLimit`

Example from [src/lessons/lesson-01/activities/code/swap/activity.json](/Users/ppa.nguyen0704/Documents/Uni/Fulda/BA/BA-Schreiben/QuartoInteract/src/lessons/lesson-01/activities/code/swap/activity.json):

```json
{
  "activityId": "code_swap_01",
  "title": "Slide 14 · Swap exercise",
  "slideLabel": "EP 2 · Code + TPS",
  "prompt": "Implement a method that returns the two input values in swapped order.",
  "language": "java",
  "starterFile": "Starter.java",
  "harnessFile": "Harness.java",
  "timeoutMs": 4000,
  "peerPreviewLimit": 2
}
```

## Generated Manifest

During render, the Lua filter in [docs/filters/quartointeract-activities.lua](/Users/ppa.nguyen0704/Documents/Uni/Fulda/BA/BA-Schreiben/QuartoInteract/docs/filters/quartointeract-activities.lua) resolves authored activities into a manifest.

In the current project, manifests may appear in:

- `generated/lessons/<lessonId>/activity-manifest.json`
- `src/lessons/<lessonId>/generated/lessons/<lessonId>/activity-manifest.json`

Example current manifest:

- [generated/lessons/lesson-01/activity-manifest.json](/Users/ppa.nguyen0704/Documents/Uni/Fulda/BA/BA-Schreiben/QuartoInteract/generated/lessons/lesson-01/activity-manifest.json)

The manifest is used by:

- server-side activity resolution
- the teacher dashboard
- runtime activity validation

## Runtime Routes

Once the server is running, the main routes are:

- home: `http://localhost:3000/`
- lesson catalog API: `http://localhost:3000/api/lessons`
- student lecture: `/lessons/<lessonId>/lecture`
- teacher slide: `/lessons/<lessonId>/lecture-slide`
- teacher dashboard: `/lessons/<lessonId>/teacher`
- WebSocket endpoint: `ws://localhost:3000/ws`

## Requirements

Install these before using the project:

- Node.js `>=20`
- `npm`
- Quarto CLI
- Docker
- `k6` if you want to run the evaluation load tests

## Environment Variables

Required:

```bash
export TEACHER_PASSWORD=1234
```

Optional:

- `PORT`: HTTP port, default `3000`
- `DOCKER_EXECUTION_IMAGE`: Java runner image name, default `quartointeract-java-runner`
- `CODE_EXECUTION_TIMEOUT_MS`: override global code execution timeout
- `QI_WS_URL`: override WebSocket URL for some helper/evidence scripts
- `BASE_URL`: override HTTP base URL for `k6` scripts
- `WS_URL`: override WebSocket URL for `k6` scripts
- `LESSON_ID`: override target lesson for selected helper scripts

## First-Time Setup

Install dependencies:

```bash
npm install
```

Set the teacher password:

```bash
export TEACHER_PASSWORD=1234
```

Build the Java runner image:

```bash
docker build -t quartointeract-java-runner docker/java-runner
```

Render the lesson decks:

```bash
npm run render
```

Start development mode:

```bash
npm run dev
```

Then open:

- `http://localhost:3000`
- the student lecture route
- the teacher slide route
- the teacher dashboard route

## Core Commands

Install dependencies:

```bash
npm install
```

Render all lessons:

```bash
npm run render
```

Build compiled output:

```bash
npm run build
```

Start development workflow:

```bash
npm run dev
```

Start the compiled server:

```bash
npm run start
```

Clean generated output:

```bash
npm run clean
```

## Testing Commands

Run the full automated test suite:

```bash
npm test
```

Run smoke tests only:

```bash
npm run test:smoke
```

Run a focused test file:

```bash
npx vitest run server/code-editor/code-execution-service.test.ts
```

```bash
npx vitest run server/state/reconnect-sync.smoke.test.ts
```

```bash
npx vitest run server/tps/tps-flow.smoke.test.ts
```

## Development Internals

Build only the browser runtime bundle:

```bash
node scripts/build-runtime.mjs
```

Watch only the browser runtime bundle:

```bash
node scripts/build-runtime.mjs --watch
```

Run the server in watch mode directly:

```bash
tsx watch server/index.ts
```

Compile TypeScript only:

```bash
tsc -p tsconfig.json
```

## Docker Runner Commands

Build the Java runner image:

```bash
docker build -t quartointeract-java-runner docker/java-runner
```

Run the runner directly against a workspace:

```bash
docker run --rm \
  --network none \
  --memory 256m \
  --cpus 0.5 \
  --pids-limit 64 \
  --read-only \
  --tmpfs /tmp:rw,size=16m \
  -v /tmp/qi-docker-shot:/workspace:rw \
  quartointeract-java-runner
```

This is useful when you want to inspect raw container execution outside the full app flow.

## Useful Inspection Commands

Show lesson folders:

```bash
find src/lessons -maxdepth 4 | sort
```

Show generated manifests:

```bash
find generated/lessons -name "activity-manifest.json" | sort
```

Inspect one manifest:

```bash
cat generated/lessons/lesson-01/activity-manifest.json
```

Inspect Quarto output:

```bash
find _output -maxdepth 4 | sort
```

Quick repo overview:

```bash
find . -maxdepth 2 \( -path ./node_modules -o -path ./.git \) -prune -o -print | sort
```

Top-level files:

```bash
ls -la
```

Search for ports, env vars, or command references:

```bash
rg -n "TEACHER_PASSWORD|PORT|docker|k6 run|npm run|quarto render" .
```

## Route Check Commands

With the server running:

Home page:

```bash
curl -i http://localhost:3000/
```

Lesson catalog:

```bash
curl -i http://localhost:3000/api/lessons
```

Student lecture:

```bash
curl -i http://localhost:3000/lessons/lesson-01/lecture
```

Teacher dashboard:

```bash
curl -i http://localhost:3000/lessons/lesson-01/teacher
```

## Chapter 7 Evaluation Commands

The repository already includes Chapter 7 evidence scripts and result files under `chapter-7/evidence`.

### WebSocket Security Assessment

Run:

```bash
node chapter-7/evidence/ws-security/run-security-assessment.mjs | tee chapter-7/evidence/ws-security/security-assessment-run.log
```

Inspect results:

```bash
cat chapter-7/evidence/ws-security/security-assessment-results.json
```

Find useful excerpts:

```bash
rg -n "Teacher authentication failed|Only teachers may|oversized payload|fake activityId|INACTIVE phase" chapter-7/evidence/ws-security/security-assessment-results.json
```

### Docker Abuse Assessment

Start the app first in another terminal:

```bash
npm run dev
```

Then run:

```bash
node chapter-7/evidence/docker-abuse/run-docker-abuse-assessment.mjs | tee chapter-7/evidence/docker-abuse/docker-abuse-run.log
```

Inspect results:

```bash
cat chapter-7/evidence/docker-abuse/docker-abuse-results.json
```

Find excerpts:

```bash
rg -n "network access|memory exhaustion|process/fork abuse|infinite loop|filesystem write|runtimeError|timeout" chapter-7/evidence/docker-abuse/docker-abuse-results.json
```

### k6 Average Load

Prepare the lesson state:

```bash
node chapter-7/evidence/k6/prepare-average-load.mjs
```

Run the scenario:

```bash
VUS=30 DURATION=3m k6 run chapter-7/evidence/k6/average-load.k6.js
```

Or capture terminal output:

```bash
VUS=30 DURATION=3m k6 run chapter-7/evidence/k6/average-load.k6.js | tee chapter-7/evidence/k6/average-load-run.log
```

Outputs:

- `chapter-7/evidence/k6/average-load-summary.json`
- `chapter-7/evidence/k6/average-load-metrics.csv`

### k6 Code-Submit Stress

Prepare lesson state:

```bash
node chapter-7/evidence/k6/prepare-average-load.mjs
```

Run a short smoke check:

```bash
VUS=2 DURATION=20s k6 run chapter-7/evidence/k6/code-submit-stress.k6.js
```

Run the stress scenario:

```bash
VUS=40 DURATION=2m MAX_SUBMIT_MS=15000 k6 run chapter-7/evidence/k6/code-submit-stress.k6.js
```

### k6 Breakpoint Series

Run:

```bash
node chapter-7/evidence/k6/run-breakpoint-series.mjs | tee chapter-7/evidence/k6/breakpoint-run.log
```

Inspect results:

```bash
cat chapter-7/evidence/k6/breakpoint-summary.json
```

### Broadcast Latency

Run:

```bash
node chapter-7/evidence/k6/broadcast-latency.mjs | tee chapter-7/evidence/k6/broadcast-latency-run.log
```

Inspect results:

```bash
cat chapter-7/evidence/k6/broadcast-latency-results.json
```

## Recommended Command Sequences

Minimal development sequence:

```bash
export TEACHER_PASSWORD=1234
docker build -t quartointeract-java-runner docker/java-runner
npm install
npm run render
npm run dev
```

Minimal verification sequence:

```bash
export TEACHER_PASSWORD=1234
npm test
npm run test:smoke
```

Minimal Chapter 7 evidence sequence:

```bash
export TEACHER_PASSWORD=1234
npm run render
npm run build
npm run start
```

Then run evidence scripts in separate terminals as needed:

```bash
node chapter-7/evidence/ws-security/run-security-assessment.mjs
```

```bash
node chapter-7/evidence/docker-abuse/run-docker-abuse-assessment.mjs
```

```bash
node chapter-7/evidence/k6/prepare-average-load.mjs
VUS=30 DURATION=3m k6 run chapter-7/evidence/k6/average-load.k6.js
```

```bash
node chapter-7/evidence/k6/run-breakpoint-series.mjs
```
