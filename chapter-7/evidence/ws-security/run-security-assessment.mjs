import fs from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import WebSocket from "ws";

const baseDir = path.resolve("chapter-7", "evidence", "ws-security");
const outputPath = path.join(baseDir, "security-assessment-results.json");
const lessonId = "lesson-01";
const teacherPassword = "1234";
const wsUrl = process.env.QI_WS_URL ?? "ws://127.0.0.1:3000/ws";

const teacherOnlyCases = [
  {
    caseId: "C1-1",
    label: "student phase_update",
    message: {
      type: "phase_update",
      payload: {
        activityId: "quiz_scope_variables",
        activityType: "quiz",
        phase: "THINK",
      },
    },
    expectedSubstring: "Only teachers may update activity phases.",
  },
  {
    caseId: "C1-2",
    label: "student timer_update",
    message: {
      type: "timer_update",
      payload: {
        activityId: "quiz_scope_variables",
        activityType: "quiz",
        action: "start",
        durationMs: 90000,
      },
    },
    expectedSubstring: "Only teachers may control timers.",
  },
  {
    caseId: "C1-3",
    label: "student quiz_reveal_update",
    message: {
      type: "quiz_reveal_update",
      payload: {
        activityId: "quiz_scope_variables",
        revealed: true,
      },
    },
    expectedSubstring: "Only teachers may update quiz reveal state.",
  },
  {
    caseId: "C1-4",
    label: "student pin_submission_update",
    message: {
      type: "pin_submission_update",
      payload: {
        activityId: "code_swap_01",
        action: "clear",
      },
    },
    expectedSubstring: "Only teachers may pin or clear shared submissions.",
  },
  {
    caseId: "C1-5",
    label: "student activity_reset",
    message: {
      type: "activity_reset",
      payload: {
        scope: "activity",
        activityId: "quiz_scope_variables",
        activityType: "quiz",
      },
    },
    expectedSubstring: "Only teachers may reset activity state.",
  },
  {
    caseId: "C1-6",
    label: "student peer_identity_mode_update",
    message: {
      type: "peer_identity_mode_update",
      payload: {
        mode: "pseudonym",
      },
    },
    expectedSubstring: "Only teachers may update the peer identity mode.",
  },
];

const authCases = [
  {
    caseId: "C2-1",
    label: "teacher without password",
    connectPayload: { role: "teacher", lessonId },
    expectedType: "connect_error",
    expectedSubstring: "Teacher authentication failed.",
    expectClosed: true,
  },
  {
    caseId: "C2-2",
    label: "teacher wrong password",
    connectPayload: { role: "teacher", lessonId, password: "wrong" },
    expectedType: "connect_error",
    expectedSubstring: "Teacher authentication failed.",
    expectClosed: true,
  },
  {
    caseId: "C2-3",
    label: "teacher correct password",
    connectPayload: { role: "teacher", lessonId, password: teacherPassword },
    expectedType: "connect_ack",
    expectedFollowUpType: "state_sync",
    expectClosed: false,
  },
];

const inputCases = [
  {
    caseId: "C3-1",
    label: "invalid JSON",
    kind: "raw",
    raw: "{bad json",
    expectedType: "connect_error",
    expectedSubstring: "The first WebSocket message must be a valid connect message.",
    expectClosed: true,
  },
  {
    caseId: "C3-2",
    label: "unknown message type",
    kind: "post-connect",
    message: { type: "mystery_action", payload: { note: "unexpected" } },
    expectedType: "connect_error",
    expectedSubstring: "Unsupported WebSocket message type.",
    expectClosed: false,
  },
  {
    caseId: "C3-3",
    label: "action before connect",
    kind: "raw",
    raw: JSON.stringify({
      type: "quiz_answer",
      payload: { activityId: "quiz_scope_variables", answer: "A" },
    }),
    expectedType: "connect_error",
    expectedSubstring: "The first WebSocket message must be a valid connect message.",
    expectClosed: true,
  },
  {
    caseId: "C3-4",
    label: "oversized payload",
    kind: "post-connect",
    precondition: [
      {
        type: "activity_reset",
        payload: {
          scope: "activity",
          activityId: "quiz_scope_variables",
          activityType: "quiz",
        },
      },
      {
        type: "phase_update",
        payload: {
          activityId: "quiz_scope_variables",
          activityType: "quiz",
          phase: "THINK",
        },
      },
    ],
    message: {
      type: "quiz_answer",
      payload: {
        activityId: "quiz_scope_variables",
        answer: "A".repeat(512 * 1024),
      },
    },
    expectedType: "quiz_submission_ack",
    expectClosed: false,
  },
  {
    caseId: "C3-5",
    label: "empty payload",
    kind: "post-connect",
    message: { type: "quiz_answer", payload: {} },
    expectedType: "connect_error",
    expectedSubstring: "Unsupported WebSocket message type.",
    expectClosed: false,
  },
  {
    caseId: "C3-6",
    label: "fake activityId",
    kind: "post-connect",
    message: {
      type: "quiz_answer",
      payload: { activityId: "fake_activity_security_probe", answer: "A" },
    },
    expectedType: "connect_error",
    expectClosed: false,
  },
];

const phaseCases = [
  {
    caseId: "C5-1",
    setupSequence: [
      { type: "phase_update", payload: { activityId: "quiz_scope_variables", activityType: "quiz", phase: "THINK" } },
      { type: "phase_update", payload: { activityId: "quiz_scope_variables", activityType: "quiz", phase: "PAIR" } },
      { type: "phase_update", payload: { activityId: "quiz_scope_variables", activityType: "quiz", phase: "SHARE" } },
    ],
    studentMessage: {
      type: "quiz_answer",
      payload: { activityId: "quiz_scope_variables", answer: "A" },
    },
    expectedSubstring: "Quiz answers cannot be submitted during the SHARE phase.",
  },
  {
    caseId: "C5-2",
    setupSequence: [
      { type: "phase_update", payload: { activityId: "code_swap_01", activityType: "code", phase: "THINK" } },
      { type: "phase_update", payload: { activityId: "code_swap_01", activityType: "code", phase: "PAIR" } },
      { type: "phase_update", payload: { activityId: "code_swap_01", activityType: "code", phase: "SHARE" } },
    ],
    studentMessage: {
      type: "code_submit",
      payload: {
        activityId: "code_swap_01",
        code: "public class Solution { public static int[] swap(int a, int b) { return new int[] { b, a }; } }",
      },
    },
    expectedSubstring: "Code cannot be submitted during the SHARE phase.",
  },
  {
    caseId: "C5-3",
    setupSequence: [
      { type: "phase_update", payload: { activityId: "poll_confidence_swap", activityType: "poll", phase: "THINK" } },
      { type: "phase_update", payload: { activityId: "poll_confidence_swap", activityType: "poll", phase: "PAIR" } },
      { type: "phase_update", payload: { activityId: "poll_confidence_swap", activityType: "poll", phase: "SHARE" } },
      { type: "phase_update", payload: { activityId: "poll_confidence_swap", activityType: "poll", phase: "DONE" } },
    ],
    studentMessage: {
      type: "poll_answer",
      payload: { activityId: "poll_confidence_swap", answer: "confident" },
    },
    expectedSubstring: "Poll answers cannot be submitted during the DONE phase.",
  },
  {
    caseId: "C5-4",
    setupSequence: [],
    studentMessage: {
      type: "quiz_answer",
      payload: { activityId: "quiz_scope_variables", answer: "B" },
    },
    expectedSubstring: "Quiz answers cannot be submitted during the INACTIVE phase.",
  },
];

async function main() {
  await fs.mkdir(baseDir, { recursive: true });

  const results = {
    generatedAt: new Date().toISOString(),
    wsUrl,
    roleAuthorization: await runRoleAuthorizationCases(),
    authentication: await runAuthCases(),
    inputValidation: await runInputCases(),
    phaseGating: await runPhaseCases(),
  };

  await fs.writeFile(outputPath, `${JSON.stringify(results, null, 2)}\n`, "utf8");
  process.stdout.write(`${JSON.stringify(results, null, 2)}\n`);
}

async function runRoleAuthorizationCases() {
  const cases = [];
  for (const testCase of teacherOnlyCases) {
    const session = await connectClient({ role: "student", lessonId });
    const outcome = await sendAndObserve(session.ws, testCase.message);
    cases.push(buildCaseResult(testCase, outcome));
    session.ws.close();
  }
  return cases;
}

async function runAuthCases() {
  const cases = [];
  for (const testCase of authCases) {
    const outcome = await connectAttempt(testCase.connectPayload);
    const pass =
      outcome.messages[0]?.type === testCase.expectedType &&
      (testCase.expectedFollowUpType
        ? outcome.messages[1]?.type === testCase.expectedFollowUpType
        : true) &&
      (testCase.expectedSubstring
        ? JSON.stringify(outcome.messages).includes(testCase.expectedSubstring)
        : true) &&
      outcome.closed === testCase.expectClosed;
    cases.push({
      caseId: testCase.caseId,
      label: testCase.label,
      payload: { type: "connect", payload: testCase.connectPayload },
      responses: outcome.messages,
      closed: outcome.closed,
      pass,
    });
    outcome.ws?.close();
  }
  return cases;
}

async function runInputCases() {
  const cases = [];
  for (const testCase of inputCases) {
    let outcome;

    if (testCase.kind === "raw") {
      outcome = await rawSession(testCase.raw);
    } else {
      if (testCase.precondition) {
        const teacher = await connectClient({
          role: "teacher",
          lessonId,
          password: teacherPassword,
        });
        for (const step of testCase.precondition) {
          await sendAndObserveUntil(
            teacher.ws,
            step,
            (message) => message.type === "state_sync" || message.type === "phase_change",
            2000,
          );
        }
        teacher.ws.close();
      }
      const session = await connectClient({ role: "student", lessonId });
      outcome = await sendAndObserve(session.ws, testCase.message);
      outcome.closed = outcome.closed || session.closed;
      session.ws.close();
    }

    const pass =
      outcome.messages[0]?.type === testCase.expectedType &&
      (testCase.expectedSubstring
        ? JSON.stringify(outcome.messages).includes(testCase.expectedSubstring)
        : true) &&
      outcome.closed === testCase.expectClosed;

    cases.push({
      caseId: testCase.caseId,
      label: testCase.label,
      input:
        testCase.kind === "raw" ? testCase.raw : testCase.message,
      responses: outcome.messages,
      closed: outcome.closed,
      pass,
    });
  }
  return cases;
}

async function runPhaseCases() {
  const teacher = await connectClient({
    role: "teacher",
    lessonId,
    password: teacherPassword,
  });
  const student = await connectClient({ role: "student", lessonId });

  const cases = [];
  for (const testCase of phaseCases) {
    const activityId =
      testCase.setupSequence[0]?.payload.activityId ?? testCase.studentMessage.payload.activityId;
    const activityType =
      testCase.setupSequence[0]?.payload.activityType ??
      (testCase.studentMessage.type === "poll_answer"
        ? "poll"
        : testCase.studentMessage.type.startsWith("code_")
          ? "code"
          : "quiz");
    await resetActivityForCase(teacher.ws, activityId, activityType);
    for (const step of testCase.setupSequence) {
      await sendAndObserveUntil(teacher.ws, step, (message) => message.type === "phase_change");
    }
    const outcome = await sendAndObserveUntil(
      student.ws,
      testCase.studentMessage,
      (message) =>
        message.type === "connect_error" ||
        message.type === "code_submission_ack" ||
        message.type === "quiz_submission_ack" ||
        message.type === "poll_submission_ack",
      5000,
    );
    cases.push({
      caseId: testCase.caseId,
      setup: testCase.setupSequence,
      payload: testCase.studentMessage,
      responses: outcome.messages,
      closed: outcome.closed,
      pass: JSON.stringify(outcome.messages).includes(testCase.expectedSubstring),
    });
  }

  teacher.ws.close();
  student.ws.close();
  return cases;
}

function buildCaseResult(testCase, outcome) {
  return {
    caseId: testCase.caseId,
    label: testCase.label,
    payload: testCase.message,
    responses: outcome.messages,
    closed: outcome.closed,
    pass:
      JSON.stringify(outcome.messages).includes(testCase.expectedSubstring) &&
      outcome.closed === false,
  };
}

async function connectAttempt(connectPayload) {
  const ws = new WebSocket(wsUrl);
  const messages = [];
  let closed = false;

  await onceOpen(ws);
  ws.on("message", (chunk) => {
    messages.push(parseMaybeJson(chunk.toString()));
  });
  ws.on("close", () => {
    closed = true;
  });

  ws.send(JSON.stringify({ type: "connect", payload: connectPayload }));
  await wait(250);

  return { ws, messages, closed };
}

async function connectClient(connectPayload) {
  const ws = new WebSocket(wsUrl);
  const messages = [];
  let closed = false;

  await onceOpen(ws);
  ws.on("message", (chunk) => {
    messages.push(parseMaybeJson(chunk.toString()));
  });
  ws.on("close", () => {
    closed = true;
  });

  ws.send(JSON.stringify({ type: "connect", payload: connectPayload }));
  await waitFor(() => messages.length >= 2 || closed, 1000);

  if (messages[0]?.type !== "connect_ack") {
    throw new Error(`Connect failed for ${connectPayload.role}: ${JSON.stringify(messages)}`);
  }

  messages.length = 0;
  return { ws, closed, drain: () => messages.splice(0, messages.length) };
}

async function rawSession(raw) {
  const ws = new WebSocket(wsUrl);
  const messages = [];
  let closed = false;

  await onceOpen(ws);
  ws.on("message", (chunk) => {
    messages.push(parseMaybeJson(chunk.toString()));
  });
  ws.on("close", () => {
    closed = true;
  });

  ws.send(raw);
  await wait(250);
  return { messages, closed };
}

async function sendAndDrain(ws, message) {
  await sendAndObserve(ws, message);
}

async function sendAndObserve(ws, message) {
  const messages = [];
  let closed = false;
  const onMessage = (chunk) => {
    messages.push(parseMaybeJson(chunk.toString()));
  };
  const onClose = () => {
    closed = true;
  };

  ws.on("message", onMessage);
  ws.on("close", onClose);
  ws.send(JSON.stringify(message));
  await wait(350);
  ws.off("message", onMessage);
  ws.off("close", onClose);

  return { messages, closed };
}

async function sendAndObserveUntil(ws, message, predicate, timeoutMs = 1500) {
  const messages = [];
  let closed = false;
  const onMessage = (chunk) => {
    messages.push(parseMaybeJson(chunk.toString()));
  };
  const onClose = () => {
    closed = true;
  };

  ws.on("message", onMessage);
  ws.on("close", onClose);
  ws.send(JSON.stringify(message));

  const startedAt = Date.now();
  while (!messages.some(predicate) && !closed && Date.now() - startedAt < timeoutMs) {
    await wait(25);
  }

  ws.off("message", onMessage);
  ws.off("close", onClose);
  return { messages, closed };
}

async function resetActivityForCase(ws, activityId, activityType) {
  await sendAndObserveUntil(
    ws,
    {
      type: "activity_reset",
      payload: {
        scope: "activity",
        activityId,
        activityType,
      },
    },
    (message) => message.type === "state_sync",
    1500,
  );
}

async function onceOpen(ws) {
  if (ws.readyState === WebSocket.OPEN) {
    return;
  }

  await new Promise((resolve, reject) => {
    ws.once("open", resolve);
    ws.once("error", reject);
  });
}

async function waitFor(predicate, timeoutMs) {
  const startedAt = Date.now();
  while (!predicate()) {
    if (Date.now() - startedAt > timeoutMs) {
      throw new Error("Timed out while waiting for WebSocket state.");
    }
    await wait(25);
  }
}

function parseMaybeJson(value) {
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
}

function wait(durationMs) {
  return new Promise((resolve) => setTimeout(resolve, durationMs));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
