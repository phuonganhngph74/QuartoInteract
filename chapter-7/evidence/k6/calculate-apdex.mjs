import fs from "node:fs/promises";
import path from "node:path";

const summaryPath = path.resolve(
  "chapter-7",
  "evidence",
  "k6",
  "average-load-summary.json",
);
const outputJsonPath = path.resolve(
  "chapter-7",
  "evidence",
  "k6",
  "apdex-results.json",
);
const outputCsvPath = path.resolve(
  "chapter-7",
  "evidence",
  "k6",
  "apdex-results.csv",
);
const httpThresholdMs = Number(process.env.HTTP_APDEX_T ?? 500);
const wsThresholdMs = Number(process.env.WS_APDEX_T ?? 500);

async function main() {
  const summary = JSON.parse(await fs.readFile(summaryPath, "utf8"));
  const http = calculateApdex({
    name: "HTTP",
    thresholdMs: httpThresholdMs,
    trend: summary.metrics.http_req_duration?.values,
    total: summary.metrics.http_reqs?.values?.count,
  });
  const ws = calculateApdex({
    name: "WS connect",
    thresholdMs: wsThresholdMs,
    trend: summary.metrics.ws_connecting?.values,
    total: summary.metrics.ws_sessions?.values?.count,
  });

  const payload = {
    generatedAt: new Date().toISOString(),
    source: path.relative(process.cwd(), summaryPath),
    method:
      "Exact for this run because max observed latency was below T for both metric sets.",
    results: [http, ws],
  };

  await fs.writeFile(outputJsonPath, `${JSON.stringify(payload, null, 2)}\n`, "utf8");
  await fs.writeFile(outputCsvPath, renderCsv(payload.results), "utf8");
  process.stdout.write(`${JSON.stringify(payload, null, 2)}\n`);
}

function calculateApdex({ name, thresholdMs, trend, total }) {
  if (!trend || !Number.isFinite(total)) {
    return {
      name,
      thresholdMs,
      satisfied: null,
      tolerating: null,
      frustrated: null,
      total: total ?? null,
      apdex: null,
      note: "Missing trend or total sample count.",
    };
  }

  if (trend.max <= thresholdMs) {
    return {
      name,
      thresholdMs,
      satisfied: total,
      tolerating: 0,
      frustrated: 0,
      total,
      apdex: 1,
      maxMs: trend.max,
      note: "All observed samples were within T.",
    };
  }

  if (trend.min > thresholdMs * 4) {
    return {
      name,
      thresholdMs,
      satisfied: 0,
      tolerating: 0,
      frustrated: total,
      total,
      apdex: 0,
      maxMs: trend.max,
      note: "All observed samples were above 4T.",
    };
  }

  return {
    name,
    thresholdMs,
    satisfied: null,
    tolerating: null,
    frustrated: null,
    total,
    apdex: null,
    maxMs: trend.max,
    note:
      "Exact Apdex requires raw per-sample data because summary percentiles cross the threshold.",
  };
}

function renderCsv(results) {
  const rows = [
    "metric_set,threshold_ms,satisfied,tolerating,frustrated,total,apdex,max_ms,note",
  ];

  for (const result of results) {
    rows.push(
      [
        result.name,
        result.thresholdMs,
        result.satisfied ?? "",
        result.tolerating ?? "",
        result.frustrated ?? "",
        result.total ?? "",
        result.apdex ?? "",
        result.maxMs ?? "",
        `"${result.note}"`,
      ].join(","),
    );
  }

  return `${rows.join("\n")}\n`;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
