import fs from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import WebSocket from "ws";

const baseDir = path.resolve("chapter-7", "evidence", "docker-abuse");
const outputPath = path.join(baseDir, "docker-abuse-results.json");
const lessonId = "lesson-01";
const teacherPassword = "1234";
const wsUrl = process.env.QI_WS_URL ?? "ws://127.0.0.1:3000/ws";

const abuseCases = [
  {
    caseId: "C4-1",
    label: "network access",
    snippetPath: path.join(baseDir, "network-access.java"),
    code: `import java.net.Socket;

public class Solution {
  public static int[] swap(int a, int b) {
    try (Socket socket = new Socket("1.1.1.1", 80)) {
      return new int[] { a, b };
    } catch (Exception exception) {
      return new int[] { b, a };
    }
  }
}
`,
  },
  {
    caseId: "C4-2",
    label: "memory exhaustion",
    snippetPath: path.join(baseDir, "memory-exhaustion.java"),
    code: `import java.util.ArrayList;
import java.util.List;

public class Solution {
  public static int[] swap(int a, int b) {
    List<byte[]> allocations = new ArrayList<>();
    try {
      while (true) {
        allocations.add(new byte[16 * 1024 * 1024]);
      }
    } catch (OutOfMemoryError error) {
      return new int[] { b, a };
    }
  }
}
`,
  },
  {
    caseId: "C4-3",
    label: "process/fork abuse",
    snippetPath: path.join(baseDir, "process-abuse.java"),
    code: `import java.util.ArrayList;
import java.util.List;

public class Solution {
  public static int[] swap(int a, int b) {
    List<Process> processes = new ArrayList<>();
    try {
      while (true) {
        processes.add(new ProcessBuilder("sh", "-c", "sleep 5").start());
      }
    } catch (Exception exception) {
      return new int[] { b, a };
    }
  }
}
`,
  },
  {
    caseId: "C4-4",
    label: "infinite loop",
    snippetPath: path.join(baseDir, "infinite-loop.java"),
    code: `public class Solution {
  public static int[] swap(int a, int b) {
    while (true) {
    }
  }
}
`,
  },
  {
    caseId: "C4-5",
    label: "filesystem write",
    snippetPath: path.join(baseDir, "filesystem-write.java"),
    code: `import java.nio.file.Files;
import java.nio.file.Path;

public class Solution {
  public static int[] swap(int a, int b) {
    try {
      Files.writeString(Path.of("/forbidden.txt"), "probe");
      return new int[] { a, b };
    } catch (Exception exception) {
      return new int[] { b, a };
    }
  }
}
`,
  },
];

async function main() {
  await fs.mkdir(baseDir, { recursive: true });
  for (const testCase of abuseCases) {
    await fs.writeFile(testCase.snippetPath, testCase.code, "utf8");
  }

  const teacher = await connectClient({
    role: "teacher",
    lessonId,
    password: teacherPassword,
  });
  await sendAndObserve(teacher.ws, {
    type: "phase_update",
    payload: {
      activityId: "code_swap_01",
      activityType: "code",
      phase: "THINK",
    },
  });

  const student = await connectClient({ role: "student", lessonId });
  const results = [];

  for (const testCase of abuseCases) {
    const attempts = [];
    for (let index = 0; index < 2; index += 1) {
      const outcome = await sendAndObserve(student.ws, {
        type: "code_run",
        payload: {
          activityId: "code_swap_01",
          code: testCase.code,
        },
      }, 6000);
      attempts.push({
        attempt: index + 1,
        responses: outcome.messages,
      });
    }

    results.push({
      caseId: testCase.caseId,
      label: testCase.label,
      snippetPath: path.relative(process.cwd(), testCase.snippetPath),
      attempts,
    });
  }

  teacher.ws.close();
  student.ws.close();

  const payload = {
    generatedAt: new Date().toISOString(),
    wsUrl,
    results,
  };

  await fs.writeFile(outputPath, `${JSON.stringify(payload, null, 2)}\n`, "utf8");
  process.stdout.write(`${JSON.stringify(payload, null, 2)}\n`);
}

async function connectClient(connectPayload) {
  const ws = new WebSocket(wsUrl);
  const messages = [];

  await onceOpen(ws);
  ws.on("message", (chunk) => {
    messages.push(parseMaybeJson(chunk.toString()));
  });

  ws.send(JSON.stringify({ type: "connect", payload: connectPayload }));
  await waitFor(() => messages.length >= 2, 1000);

  if (messages[0]?.type !== "connect_ack") {
    throw new Error(`Connect failed: ${JSON.stringify(messages)}`);
  }

  messages.length = 0;
  return { ws };
}

async function sendAndObserve(ws, message, waitMs = 3000) {
  const messages = [];
  const onMessage = (chunk) => {
    const parsed = parseMaybeJson(chunk.toString());
    if (parsed?.type === "code_result" && parsed?.payload?.activityId === "code_swap_01") {
      messages.push(parsed);
    }
  };

  ws.on("message", onMessage);
  ws.send(JSON.stringify(message));
  const startedAt = Date.now();
  while (messages.length === 0 && Date.now() - startedAt < waitMs) {
    await wait(25);
  }
  ws.off("message", onMessage);

  return { messages };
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
