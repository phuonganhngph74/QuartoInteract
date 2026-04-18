import fs from "node:fs/promises";
import http from "node:http";
import path from "node:path";
import process from "node:process";
import { spawn } from "node:child_process";

const rootDir = process.cwd();
const baseDir = path.resolve("chapter-7", "evidence", "k6");
const scriptPath = path.join(baseDir, "code-submit-stress.k6.js");
const preparePath = path.join(baseDir, "prepare-average-load.mjs");
const summaryPath = path.join(baseDir, "breakpoint-summary.json");
const metricsPath = path.join(baseDir, "breakpoint-metrics.csv");

const stages = parseStages(process.env.BREAKPOINT_VUS ?? "10,20,30,40");
const duration = process.env.BREAKPOINT_DURATION ?? "30s";
const maxSubmitMs = process.env.MAX_SUBMIT_MS ?? "15000";

async function main() {
  const results = [];

  for (const vus of stages) {
    const stageDir = path.join(baseDir, `breakpoint-vus-${vus}`);
    await fs.mkdir(stageDir, { recursive: true });

    const prepareResult = await runCommand("node", [preparePath], {
      logPath: path.join(stageDir, "prepare.log"),
    });

    if (prepareResult.exitCode !== 0) {
      results.push({
        vus,
        duration,
        prepareExitCode: prepareResult.exitCode,
        k6ExitCode: null,
        health: await checkHealth(),
        note: "Preparation failed; stage was not executed.",
      });
      break;
    }

    const runResult = await runCommand(
      "k6",
      ["run", scriptPath],
      {
        env: {
          ...process.env,
          VUS: String(vus),
          DURATION: duration,
          MAX_SUBMIT_MS: maxSubmitMs,
          OUT_DIR: stageDir,
        },
        logPath: path.join(stageDir, "run.log"),
      },
    );

    const stageSummaryFile = path.join(stageDir, "code-submit-stress-summary.json");
    const stageSummary = await readJsonIfPresent(stageSummaryFile);
    const health = await checkHealth();
    results.push({
      vus,
      duration,
      prepareExitCode: prepareResult.exitCode,
      k6ExitCode: runResult.exitCode,
      health,
      metrics: summarizeStage(stageSummary),
      evidenceDirectory: path.relative(rootDir, stageDir),
    });

    if (!health.ok) {
      break;
    }
  }

  const payload = {
    generatedAt: new Date().toISOString(),
    stages,
    duration,
    maxSubmitMs: Number(maxSubmitMs),
    results,
  };

  await fs.writeFile(summaryPath, `${JSON.stringify(payload, null, 2)}\n`, "utf8");
  await fs.writeFile(metricsPath, renderCsv(results), "utf8");
  process.stdout.write(`${JSON.stringify(payload, null, 2)}\n`);
}

function summarizeStage(summary) {
  if (!summary?.metrics) {
    return null;
  }

  const iterations = summary.metrics.iterations?.values?.count ?? 0;
  const checkPasses = summary.metrics.checks?.values?.passes ?? 0;
  const checkFails = summary.metrics.checks?.values?.fails ?? 0;
  const submitPasses = summary.metrics.stress_code_submit_success?.values?.passes ?? 0;
  const submitFails = summary.metrics.stress_code_submit_success?.values?.fails ?? 0;
  const submitTrend = summary.metrics.stress_code_submit_duration?.values ?? {};
  const timeoutCount =
    summary.metrics.stress_code_submit_timeout_count?.values?.count ?? 0;

  return {
    iterations,
    checkPasses,
    checkFails,
    handshakeCheckRate: safeRate(checkPasses, checkPasses + checkFails),
    submitSuccessPasses: submitPasses,
    submitSuccessFails: submitFails,
    measuredSubmitSuccessRate: safeRate(submitPasses, submitPasses + submitFails),
    endToEndAckRateAllIterations: safeRate(submitPasses, iterations),
    submitDurationAvgMs: submitTrend.avg ?? null,
    submitDurationP50Ms: submitTrend["p(50)"] ?? submitTrend.med ?? null,
    submitDurationP95Ms: submitTrend["p(95)"] ?? null,
    submitDurationMaxMs: submitTrend.max ?? null,
    clientNoAckTimeoutCount: timeoutCount,
  };
}

function renderCsv(results) {
  const rows = [
    [
      "vus",
      "duration",
      "k6_exit_code",
      "health_ok",
      "iterations",
      "handshake_check_rate",
      "measured_submit_success_rate",
      "end_to_end_ack_rate_all_iterations",
      "submit_duration_avg_ms",
      "submit_duration_p95_ms",
      "submit_duration_max_ms",
      "client_no_ack_timeout_count",
      "evidence_directory",
    ],
  ];

  for (const result of results) {
    const metrics = result.metrics ?? {};
    rows.push([
      result.vus,
      result.duration,
      result.k6ExitCode ?? "",
      result.health?.ok ?? false,
      metrics.iterations ?? "",
      metrics.handshakeCheckRate ?? "",
      metrics.measuredSubmitSuccessRate ?? "",
      metrics.endToEndAckRateAllIterations ?? "",
      metrics.submitDurationAvgMs ?? "",
      metrics.submitDurationP95Ms ?? "",
      metrics.submitDurationMaxMs ?? "",
      metrics.clientNoAckTimeoutCount ?? "",
      result.evidenceDirectory ?? "",
    ]);
  }

  return `${rows.map((row) => row.join(",")).join("\n")}\n`;
}

function parseStages(value) {
  return value
    .split(",")
    .map((item) => Number(item.trim()))
    .filter((item) => Number.isFinite(item) && item > 0);
}

function safeRate(numerator, denominator) {
  return denominator > 0 ? numerator / denominator : null;
}

async function readJsonIfPresent(filePath) {
  try {
    return JSON.parse(await fs.readFile(filePath, "utf8"));
  } catch {
    return null;
  }
}

async function runCommand(command, args, options = {}) {
  const output = [];

  const exitCode = await new Promise((resolve) => {
    const child = spawn(command, args, {
      cwd: rootDir,
      env: options.env ?? process.env,
      stdio: ["ignore", "pipe", "pipe"],
    });

    child.stdout.on("data", (chunk) => output.push(chunk));
    child.stderr.on("data", (chunk) => output.push(chunk));
    child.on("error", (error) => {
      output.push(Buffer.from(`${error.stack ?? error.message}\n`));
      resolve(1);
    });
    child.on("close", (code) => resolve(code ?? 0));
  });

  if (options.logPath) {
    await fs.writeFile(options.logPath, Buffer.concat(output));
  }

  return { exitCode };
}

async function checkHealth() {
  return new Promise((resolve) => {
    const request = http.get("http://127.0.0.1:3000/api/lessons", (response) => {
      response.resume();
      response.on("end", () => {
        resolve({
          ok: response.statusCode === 200,
          statusCode: response.statusCode,
        });
      });
    });

    request.setTimeout(5000, () => {
      request.destroy();
      resolve({
        ok: false,
        statusCode: null,
        error: "timeout",
      });
    });

    request.on("error", (error) => {
      resolve({
        ok: false,
        statusCode: null,
        error: error.message,
      });
    });
  });
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
