import fs from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import WebSocket from "ws";

const baseDir = path.resolve("chapter-7", "evidence", "k6");
const outputJsonPath = path.join(baseDir, "broadcast-latency-results.json");
const outputCsvPath = path.join(baseDir, "broadcast-latency-metrics.csv");
const lessonId = process.env.LESSON_ID ?? "lesson-01";
const teacherPassword = process.env.TEACHER_PASSWORD ?? "1234";
const wsUrl = process.env.QI_WS_URL ?? "ws://127.0.0.1:3000/ws";
const studentCount = Number(process.env.STUDENTS ?? 30);
const activityId = "quiz_scope_variables";

async function main() {
  await fs.mkdir(baseDir, { recursive: true });

  const students = [];
  for (let index = 0; index < studentCount; index += 1) {
    students.push(
      await connect({
        role: "student",
        lessonId,
        displayName: `broadcast-student-${index + 1}`,
      }),
    );
  }

  const teacher = await connect({
    role: "teacher",
    lessonId,
    password: teacherPassword,
  });

  await sendAndWait(teacher.ws, {
    type: "activity_reset",
    payload: {
      scope: "activity",
      activityId,
      activityType: "quiz",
    },
  });

  await sendAndWait(teacher.ws, {
    type: "phase_update",
    payload: {
      activityId,
      activityType: "quiz",
      phase: "THINK",
    },
  });

  await sendAndWait(teacher.ws, {
    type: "quiz_reveal_update",
    payload: {
      activityId,
      revealed: false,
    },
  });

  await wait(250);

  const received = [];
  const sendAt = Date.now();

  for (const [index, student] of students.entries()) {
    student.ws.on("message", (chunk) => {
      const message = parseMaybeJson(chunk.toString());
      if (
        message?.type === "quiz_reveal_state" &&
        message.payload?.activityId === activityId &&
        message.payload?.revealed === true &&
        !received.some((entry) => entry.studentIndex === index + 1)
      ) {
        received.push({
          studentIndex: index + 1,
          delayMs: Date.now() - sendAt,
        });
      }
    });
  }

  teacher.ws.send(
    JSON.stringify({
      type: "quiz_reveal_update",
      payload: {
        activityId,
        revealed: true,
      },
    }),
  );

  await waitFor(() => received.length === studentCount, 5000).catch(() => null);

  for (const student of students) {
    student.ws.close();
  }
  teacher.ws.close();

  const delays = received.map((entry) => entry.delayMs).sort((left, right) => left - right);
  const payload = {
    generatedAt: new Date().toISOString(),
    lessonId,
    activityId,
    event: "quiz_reveal_update true",
    studentCount,
    deliveredCount: received.length,
    deliveryCompleteness: studentCount > 0 ? received.length / studentCount : 0,
    sendAt,
    delays,
    p50Ms: percentile(delays, 0.5),
    p95Ms: percentile(delays, 0.95),
    p99Ms: percentile(delays, 0.99),
    maxMs: delays.at(-1) ?? null,
    minMs: delays[0] ?? null,
    received,
  };

  await fs.writeFile(outputJsonPath, `${JSON.stringify(payload, null, 2)}\n`, "utf8");
  await fs.writeFile(outputCsvPath, renderCsv(payload), "utf8");
  process.stdout.write(`${JSON.stringify(payload, null, 2)}\n`);
}

async function connect(connectPayload) {
  const ws = new WebSocket(wsUrl);
  const messages = [];

  await onceOpen(ws);
  ws.on("message", (chunk) => {
    messages.push(parseMaybeJson(chunk.toString()));
  });

  ws.send(
    JSON.stringify({
      type: "connect",
      payload: connectPayload,
    }),
  );

  await waitFor(() => messages.some((message) => message.type === "state_sync"), 2000);

  if (messages[0]?.type !== "connect_ack") {
    throw new Error(`Connect failed: ${JSON.stringify(messages)}`);
  }

  messages.length = 0;
  return { ws };
}

async function sendAndWait(ws, message) {
  const messages = [];
  const onMessage = (chunk) => messages.push(parseMaybeJson(chunk.toString()));
  ws.on("message", onMessage);
  ws.send(JSON.stringify(message));
  await waitFor(
    () =>
      messages.some(
        (candidate) =>
          candidate.type === "state_sync" ||
          candidate.type === "phase_change" ||
          candidate.type === "quiz_reveal_state" ||
          candidate.type === "connect_error",
      ),
    2000,
  ).catch(() => null);
  ws.off("message", onMessage);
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
      throw new Error("Timed out while waiting for condition.");
    }
    await wait(10);
  }
}

function wait(durationMs) {
  return new Promise((resolve) => setTimeout(resolve, durationMs));
}

function parseMaybeJson(value) {
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

function percentile(values, percentileValue) {
  if (values.length === 0) {
    return null;
  }

  const index = (values.length - 1) * percentileValue;
  const lower = Math.floor(index);
  const upper = Math.ceil(index);
  if (lower === upper) {
    return values[lower];
  }

  return values[lower] + (values[upper] - values[lower]) * (index - lower);
}

function renderCsv(payload) {
  return `${[
    "metric,value",
    `student_count,${payload.studentCount}`,
    `delivered_count,${payload.deliveredCount}`,
    `delivery_completeness,${payload.deliveryCompleteness}`,
    `min_delay_ms,${payload.minMs ?? ""}`,
    `p50_delay_ms,${payload.p50Ms ?? ""}`,
    `p95_delay_ms,${payload.p95Ms ?? ""}`,
    `p99_delay_ms,${payload.p99Ms ?? ""}`,
    `max_delay_ms,${payload.maxMs ?? ""}`,
  ].join("\n")}\n`;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
