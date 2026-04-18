import fs from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import WebSocket from "ws";

const lessonId = process.env.LESSON_ID ?? "lesson-01";
const teacherPassword = process.env.TEACHER_PASSWORD ?? "1234";
const wsUrl = process.env.QI_WS_URL ?? "ws://127.0.0.1:3000/ws";
const outputPath = path.resolve(
  "chapter-7",
  "evidence",
  "k6",
  "average-load-prep.log",
);

const activities = [
  {
    activityId: "quiz_scope_variables",
    activityType: "quiz",
  },
  {
    activityId: "code_swap_01",
    activityType: "code",
  },
  {
    activityId: "poll_confidence_swap",
    activityType: "poll",
  },
];

async function main() {
  const session = await connectTeacher();
  const events = [];

  events.push(
    await sendAndWait(session.ws, {
      type: "activity_reset",
      payload: {
        scope: "all",
      },
    }),
  );

  for (const activity of activities) {
    events.push(
      await sendAndWait(session.ws, {
        type: "phase_update",
        payload: {
          activityId: activity.activityId,
          activityType: activity.activityType,
          phase: "THINK",
        },
      }),
    );
  }

  session.ws.close();

  const payload = {
    generatedAt: new Date().toISOString(),
    lessonId,
    wsUrl,
    targetPhase: "THINK",
    events,
  };

  await fs.writeFile(outputPath, `${JSON.stringify(payload, null, 2)}\n`, "utf8");
  process.stdout.write(`${JSON.stringify(payload, null, 2)}\n`);
}

async function connectTeacher() {
  const ws = new WebSocket(wsUrl);
  const messages = [];

  await onceOpen(ws);
  ws.on("message", (chunk) => {
    messages.push(parseMaybeJson(chunk.toString()));
  });

  ws.send(
    JSON.stringify({
      type: "connect",
      payload: {
        role: "teacher",
        lessonId,
        password: teacherPassword,
      },
    }),
  );

  await waitFor(() => messages.some((message) => message.type === "state_sync"), 1500);

  if (messages[0]?.type !== "connect_ack") {
    throw new Error(`Teacher setup connection failed: ${JSON.stringify(messages)}`);
  }

  messages.length = 0;
  return { ws };
}

async function sendAndWait(ws, message) {
  const messages = [];
  const onMessage = (chunk) => {
    messages.push(parseMaybeJson(chunk.toString()));
  };

  ws.on("message", onMessage);
  ws.send(JSON.stringify(message));

  await waitFor(
    () =>
      messages.some(
        (candidate) =>
          candidate.type === "state_sync" ||
          candidate.type === "phase_change" ||
          candidate.type === "connect_error",
      ),
    2000,
  );

  ws.off("message", onMessage);

  return {
    sent: message,
    received: messages,
  };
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
      throw new Error("Timed out while waiting for WebSocket response.");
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
