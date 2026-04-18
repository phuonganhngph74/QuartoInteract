import ws from "k6/ws";
import { check, sleep } from "k6";
import { Counter, Rate, Trend } from "k6/metrics";

const baseUrl = __ENV.BASE_URL || "http://127.0.0.1:3000";
const wsUrl = __ENV.WS_URL || baseUrl.replace(/^http/, "ws") + "/ws";
const lessonId = __ENV.LESSON_ID || "lesson-01";
const vus = Number(__ENV.VUS || 40);
const duration = __ENV.DURATION || "2m";
const maxSubmitMs = Number(__ENV.MAX_SUBMIT_MS || 15000);

const codeActivityId = "code_swap_01";

const stressSubmitDuration = new Trend("stress_code_submit_duration", true);
const stressSessionDuration = new Trend("stress_ws_session_duration", true);
const stressSubmitSuccess = new Rate("stress_code_submit_success");
const stressSubmitTimeouts = new Counter("stress_code_submit_timeout_count");
const stressProtocolErrors = new Counter("stress_protocol_errors");

export const options = {
  scenarios: {
    concurrent_code_submissions: {
      executor: "constant-vus",
      vus,
      duration,
      gracefulStop: "45s",
    },
  },
  thresholds: {
    ws_connecting: ["p(95)<1000"],
    stress_code_submit_success: ["rate>0.80"],
    stress_code_submit_duration: ["p(95)<10000"],
  },
  summaryTrendStats: ["min", "avg", "med", "p(50)", "p(90)", "p(95)", "p(99)", "max"],
};

export default function () {
  let stateSyncReceived = false;
  let submitStartedAt = null;
  let ackReceived = false;
  let resultRecorded = false;
  const sessionStartedAt = Date.now();

  const response = ws.connect(wsUrl, {}, (socket) => {
    socket.on("open", () => {
      socket.send(
        JSON.stringify({
          type: "connect",
          payload: {
            role: "student",
            lessonId,
            displayName: `stress-student-${__VU}-${__ITER}`,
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
        stressProtocolErrors.add(1);
        recordFailureOnce();
        socket.close();
        return;
      }

      if (message.type === "state_sync" && !stateSyncReceived) {
        stateSyncReceived = true;
        submitStartedAt = Date.now();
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

      if (message.type === "code_submission_ack" && submitStartedAt !== null) {
        ackReceived = true;
        resultRecorded = true;
        stressCodeSubmitSuccess(true);
        stressSubmitDuration.add(Date.now() - submitStartedAt);
        socket.close();
      }
    });

    socket.on("close", () => {
      if (!ackReceived) {
        recordFailureOnce();
      }
      stressSessionDuration.add(Date.now() - sessionStartedAt);
    });

    socket.setTimeout(() => {
      if (!ackReceived) {
        stressSubmitTimeouts.add(1);
        recordFailureOnce();
      }
      socket.close();
    }, maxSubmitMs);

    function recordFailureOnce() {
      if (!resultRecorded) {
        resultRecorded = true;
        stressCodeSubmitSuccess(false);
      }
    }
  });

  check(response, {
    "websocket handshake succeeded": (result) => result && result.status === 101,
  });

  sleep(Math.random() * 0.75);
}

function stressCodeSubmitSuccess(value) {
  stressSubmitSuccess.add(value);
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
    [`${outDir}/code-submit-stress-summary.json`]: JSON.stringify(data, null, 2),
    [`${outDir}/code-submit-stress-metrics.csv`]: renderMetricCsv(data),
  };
}

function renderConsoleSummary(data) {
  return `${[
    ["metric", "p50", "p95", "p99", "avg", "max", "rate/count"].join(","),
    ...metricRows(data),
  ].join("\n")}\n`;
}

function renderMetricCsv(data) {
  return `${[
    ["metric", "p50", "p95", "p99", "avg", "min", "max", "rate", "count"].join(","),
    ...metricRows(data, true),
  ].join("\n")}\n`;
}

function metricRows(data, full = false) {
  const metricNames = [
    "ws_connecting",
    "stress_code_submit_duration",
    "stress_ws_session_duration",
    "stress_code_submit_success",
    "stress_code_submit_timeout_count",
    "stress_protocol_errors",
    "checks",
    "iterations",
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
        value(values.max),
        value(values.rate ?? values.count),
      ].join(",");
    });
}

function value(input) {
  return input === undefined ? "" : String(input);
}
