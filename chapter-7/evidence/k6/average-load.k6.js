import http from "k6/http";
import ws from "k6/ws";
import { check, sleep } from "k6";
import { Counter, Rate, Trend } from "k6/metrics";

const baseUrl = __ENV.BASE_URL || "http://127.0.0.1:3000";
const wsUrl = __ENV.WS_URL || baseUrl.replace(/^http/, "ws") + "/ws";
const lessonId = __ENV.LESSON_ID || "lesson-01";
const vus = Number(__ENV.VUS || 30);
const duration = __ENV.DURATION || "3m";
const maxWsSessionMs = Number(__ENV.MAX_WS_SESSION_MS || 30000);

const quizActivityId = "quiz_scope_variables";
const codeActivityId = "code_swap_01";
const pollActivityId = "poll_confidence_swap";

const codeRunDuration = new Trend("code_run_duration", true);
const codeSubmitDuration = new Trend("code_submit_duration", true);
const stateSyncWaitDuration = new Trend("state_sync_wait_duration", true);
const wsSessionDuration = new Trend("ws_session_duration", true);
const codeRunSuccess = new Rate("code_run_success");
const codeSubmitAck = new Rate("code_submit_ack");
const wsSessionSuccess = new Rate("ws_session_success");
const protocolErrors = new Counter("protocol_errors");
const quizAck = new Rate("quiz_ack");
const pollAck = new Rate("poll_ack");

export const options = {
  scenarios: {
    average_lecture_load: {
      executor: "constant-vus",
      vus,
      duration,
      gracefulStop: "30s",
    },
  },
  thresholds: {
    http_req_failed: ["rate<0.01"],
    http_req_duration: ["p(95)<1000"],
    ws_connecting: ["p(95)<500"],
    ws_session_success: ["rate>0.95"],
    code_run_success: ["rate>0.90"],
    code_submit_ack: ["rate>0.90"],
  },
  summaryTrendStats: ["min", "avg", "med", "p(50)", "p(90)", "p(95)", "p(99)", "max"],
};

export default function () {
  const home = http.get(`${baseUrl}/`);
  check(home, {
    "home page reachable": (response) => response.status === 200,
  });

  const lessons = http.get(`${baseUrl}/api/lessons`);
  check(lessons, {
    "lesson catalog reachable": (response) => response.status === 200,
  });

  const lecture = http.get(`${baseUrl}/lessons/${lessonId}/lecture`);
  check(lecture, {
    "student lecture reachable": (response) => response.status === 200,
  });

  runWebSocketStudentSession();
  sleep(Math.random() * 2 + 1);
}

function runWebSocketStudentSession() {
  const sessionStartedAt = Date.now();
  let connectedAt = null;
  let stateSyncReceived = false;
  let quizAckReceived = false;
  let codeRunStartedAt = null;
  let codeSubmitStartedAt = null;
  let codeRunCompleted = false;
  let codeSubmitCompleted = false;
  let pollAckReceived = false;

  const response = ws.connect(wsUrl, {}, (socket) => {
    socket.on("open", () => {
      connectedAt = Date.now();
      socket.send(
        JSON.stringify({
          type: "connect",
          payload: {
            role: "student",
            lessonId,
            displayName: `k6-student-${__VU}-${__ITER}`,
          },
        }),
      );
    });

    socket.on("message", (rawMessage) => {
      const message = parseMaybeJson(rawMessage);

      if (!message || typeof message !== "object") {
        return;
      }

      if (message.type === "connect_error") {
        protocolErrors.add(1);
        return;
      }

      if (message.type === "state_sync" && !stateSyncReceived) {
        stateSyncReceived = true;
        stateSyncWaitDuration.add(Date.now() - connectedAt);
        sendQuizAnswer(socket);
        codeRunStartedAt = Date.now();
        socket.send(
          JSON.stringify({
            type: "code_run",
            payload: {
              activityId: codeActivityId,
              code: buildPassingCode(),
            },
          }),
        );
        return;
      }

      if (message.type === "quiz_submission_ack") {
        quizAckReceived = true;
        quizAck.add(true);
        return;
      }

      if (message.type === "code_result" && codeRunStartedAt !== null && !codeRunCompleted) {
        codeRunCompleted = true;
        codeRunDuration.add(Date.now() - codeRunStartedAt);
        codeRunSuccess.add(
          message.payload?.compiled === true &&
            !message.payload?.timeout &&
            !message.payload?.runtimeError &&
            !message.payload?.compilationError,
        );

        codeSubmitStartedAt = Date.now();
        socket.send(
          JSON.stringify({
            type: "code_submit",
            payload: {
              activityId: codeActivityId,
              code: buildPassingCode(),
            },
          }),
        );
        return;
      }

      if (message.type === "code_submission_ack" && codeSubmitStartedAt !== null) {
        codeSubmitCompleted = true;
        codeSubmitDuration.add(Date.now() - codeSubmitStartedAt);
        codeSubmitAck.add(true);
        sendPollAnswer(socket);
        return;
      }

      if (message.type === "poll_submission_ack") {
        pollAckReceived = true;
        pollAck.add(true);
        socket.setTimeout(() => socket.close(), 100);
      }
    });

    socket.on("close", () => {
      const succeeded =
        stateSyncReceived &&
        quizAckReceived &&
        codeRunCompleted &&
        codeSubmitCompleted &&
        pollAckReceived;
      wsSessionSuccess.add(succeeded);
      wsSessionDuration.add(Date.now() - sessionStartedAt);
    });

    socket.setTimeout(() => {
      if (!stateSyncReceived) {
        protocolErrors.add(1);
      }
      socket.close();
    }, maxWsSessionMs);
  });

  check(response, {
    "websocket handshake succeeded": (result) => result && result.status === 101,
  });
}

function sendQuizAnswer(socket) {
  socket.send(
    JSON.stringify({
      type: "quiz_answer",
      payload: {
        activityId: quizActivityId,
        answer: "A",
      },
    }),
  );
}

function sendPollAnswer(socket) {
  socket.send(
    JSON.stringify({
      type: "poll_answer",
      payload: {
        activityId: pollActivityId,
        answer: "A",
      },
    }),
  );
}

function buildPassingCode() {
  return "public class Solution { public static int[] swap(int a, int b) { return new int[] { b, a }; } }";
}

function parseMaybeJson(value) {
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

export function handleSummary(data) {
  const outDir = __ENV.OUT_DIR || "chapter-7/evidence/k6";
  return {
    stdout: renderConsoleSummary(data),
    [`${outDir}/average-load-summary.json`]: JSON.stringify(data, null, 2),
    [`${outDir}/average-load-metrics.csv`]: renderMetricCsv(data),
  };
}

function renderConsoleSummary(data) {
  const rows = [
    ["metric", "p50", "p95", "p99", "avg", "rate/count"].join(","),
    ...metricRows(data),
  ];
  return `${rows.join("\n")}\n`;
}

function renderMetricCsv(data) {
  return `${[
    ["metric", "p50", "p95", "p99", "avg", "min", "max", "rate", "count"].join(","),
    ...metricRows(data, true),
  ].join("\n")}\n`;
}

function metricRows(data, full = false) {
  const metricNames = [
    "http_req_duration",
    "ws_connecting",
    "state_sync_wait_duration",
    "code_run_duration",
    "code_submit_duration",
    "ws_session_duration",
    "http_req_failed",
    "ws_session_success",
    "code_run_success",
    "code_submit_ack",
    "quiz_ack",
    "poll_ack",
    "protocol_errors",
  ];

  return metricNames
    .filter((name) => data.metrics[name])
    .map((name) => {
      const values = data.metrics[name].values || {};
      if (full) {
        return [
          name,
          value(values["p(50)"] ?? values.med),
          value(values["p(95)"]),
          value(values["p(99)"]),
          value(values.avg),
          value(values.min),
          value(values.max),
          value(values.rate),
          value(values.count),
        ].join(",");
      }

      return [
        name,
        value(values["p(50)"] ?? values.med),
        value(values["p(95)"]),
        value(values["p(99)"]),
        value(values.avg),
        value(values.rate ?? values.count),
      ].join(",");
    });
}

function value(input) {
  return input === undefined ? "" : String(input);
}
