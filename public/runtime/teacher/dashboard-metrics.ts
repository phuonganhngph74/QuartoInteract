import type { CodeActivityStateSummary } from "../../../src/shared/ws/code-editor.js";
import type {
  ActivityStateSummary,
  PollActivityStateSummary,
  QuizActivityStateSummary,
} from "../../../src/shared/ws/connect.js";
import type { SessionPresenceStatePayload } from "../../../src/shared/ws/presence.js";
import type { SelectedActivitySummary } from "./activity-navigation.js";

export interface DashboardMetricsRenderData {
  selectedActivity: SelectedActivitySummary | null;
  activities: ActivityStateSummary[];
  quizActivities: QuizActivityStateSummary[];
  pollActivities: PollActivityStateSummary[];
  codeActivities: CodeActivityStateSummary[];
  sessionPresence: SessionPresenceStatePayload | null;
}

export function renderDashboardMetrics(
  targetElement: HTMLElement,
  data: DashboardMetricsRenderData,
) {
  if (!data.selectedActivity) {
    targetElement.innerHTML = `<div class="dashboard-empty-state">Select an activity to inspect live metrics.</div>`;
    return;
  }

  const connectedCount = data.sessionPresence?.studentCount ?? 0;

  if (data.selectedActivity.type === "code") {
    const codeSummary =
      data.codeActivities.find(
        (summary) => summary.activityId === data.selectedActivity?.activityId,
      ) ?? null;
    const submittedCount = codeSummary?.totalSubmissions ?? 0;
    const passingCount =
      codeSummary?.latestSubmissions.filter((submission) => submission.passed)
        .length ?? 0;
    const failingCount = submittedCount - passingCount;

    targetElement.innerHTML = [
      createMetricCardHtml(
        "Connected",
        String(connectedCount),
        "students live",
      ),
      createMetricCardHtml(
        "Submitted",
        String(submittedCount),
        "code submissions",
      ),
      createMetricCardHtml(
        "Pass all tests",
        String(passingCount),
        "latest passing solutions",
      ),
      createMetricCardHtml(
        "Fail",
        String(failingCount),
        "compile or test failures",
      ),
    ].join("");

    return;
  }

  if (data.selectedActivity.type === "quiz") {
    const quizSummary =
      data.quizActivities.find(
        (summary) => summary.activityId === data.selectedActivity?.activityId,
      ) ?? null;
    const submittedCount = quizSummary?.totalSubmissions ?? 0;
    const [topAnswer, topAnswerCount] = getTopDistributionEntry(
      quizSummary?.distribution ?? {},
    );

    targetElement.innerHTML = [
      createMetricCardHtml(
        "Connected",
        String(connectedCount),
        "students live",
      ),
      createMetricCardHtml(
        "Submitted",
        String(submittedCount),
        "quiz submissions",
      ),
      createMetricCardHtml(
        "Top answer",
        topAnswer ?? "—",
        topAnswerCount > 0 ? `${topAnswerCount} students` : "no answers yet",
      ),
      createMetricCardHtml(
        "Answer choices",
        String(Object.keys(quizSummary?.distribution ?? {}).length),
        "options with responses",
      ),
    ].join("");

    return;
  }

  const pollSummary =
    data.pollActivities.find(
      (summary) => summary.activityId === data.selectedActivity?.activityId,
    ) ?? null;
  const submittedCount = pollSummary?.totalSubmissions ?? 0;
  const [topAnswer, topAnswerCount] = getTopDistributionEntry(
    pollSummary?.distribution ?? {},
  );

  targetElement.innerHTML = [
    createMetricCardHtml("Connected", String(connectedCount), "students live"),
    createMetricCardHtml("Submitted", String(submittedCount), "poll responses"),
    createMetricCardHtml(
      "Top answer",
      topAnswer ?? "—",
      topAnswerCount > 0 ? `${topAnswerCount} students` : "no answers yet",
    ),
    createMetricCardHtml(
      "Answer choices",
      String(Object.keys(pollSummary?.distribution ?? {}).length),
      "response groups",
    ),
  ].join("");
}

function createMetricCardHtml(
  label: string,
  value: string,
  meta: string,
): string {
  return (
    `<article class="dashboard-metric-card">` +
    `<div class="dashboard-metric-label">${label}</div>` +
    `<div class="dashboard-metric-value">${value}</div>` +
    `<div class="dashboard-metric-meta">${meta}</div>` +
    `</article>`
  );
}

function getTopDistributionEntry(
  distribution: Record<string, number>,
): [string | null, number] {
  const distributionEntries = Object.entries(distribution);
  if (distributionEntries.length === 0) {
    return [null, 0];
  }

  const [topAnswer, topCount] = distributionEntries.sort(
    (leftEntry, rightEntry) => rightEntry[1] - leftEntry[1],
  )[0];
  return [topAnswer, topCount];
}
