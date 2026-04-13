import type { CodeActivityStateSummary } from "../../../src/shared/ws/code-editor.js";
import type {
  PollActivityStateSummary,
  QuizActivityStateSummary,
} from "../../../src/shared/ws/connect.js";
import type { SelectedActivitySummary } from "./activity-navigation.js";

export interface ActivityPanelsRenderData {
  selectedActivity: SelectedActivitySummary | null;
  quizActivities: QuizActivityStateSummary[];
  pollActivities: PollActivityStateSummary[];
  codeActivities: CodeActivityStateSummary[];
}

export function renderSelectedActivityPanels(
  chartTitleElement: HTMLElement,
  chartSubtitleElement: HTMLElement,
  chartBodyElement: HTMLElement,
  data: ActivityPanelsRenderData,
) {
  if (!data.selectedActivity) {
    chartTitleElement.textContent = "Selected activity overview";
    chartSubtitleElement.textContent =
      "Choose an activity from the dashboard navigation.";
    chartBodyElement.innerHTML =
      `<div class="dashboard-empty-state">No live activity selected.</div>`;
    return;
  }

  if (data.selectedActivity.type === "quiz") {
    const quizSummary =
      data.quizActivities.find(
        (summary) => summary.activityId === data.selectedActivity?.activityId,
      ) ?? null;

    chartTitleElement.textContent = "Quiz answer distribution";
    chartSubtitleElement.textContent =
      "Live answer counts for the selected quiz activity.";
    chartBodyElement.innerHTML = renderDistributionChart(
      quizSummary?.distribution ?? {},
      quizSummary?.totalSubmissions ?? 0,
    );
    return;
  }

  if (data.selectedActivity.type === "poll") {
    const pollSummary =
      data.pollActivities.find(
        (summary) => summary.activityId === data.selectedActivity?.activityId,
      ) ?? null;

    chartTitleElement.textContent = "Poll distribution";
    chartSubtitleElement.textContent =
      "Live response groups for the selected poll activity.";
    chartBodyElement.innerHTML = renderDistributionChart(
      pollSummary?.distribution ?? {},
      pollSummary?.totalSubmissions ?? 0,
    );
    return;
  }

  chartTitleElement.textContent = "Selected activity overview";
  chartSubtitleElement.textContent =
    "Code activities are reviewed in the workspace above.";
  chartBodyElement.innerHTML =
    `<div class="dashboard-empty-state">` +
    `Code activity distribution is hidden while the review workspace is active.` +
    `</div>`;
}

function renderDistributionChart(
  distribution: Record<string, number>,
  totalSubmissions: number,
): string {
  const distributionEntries = Object.entries(distribution).sort(
    (left, right) => right[1] - left[1],
  );

  if (distributionEntries.length === 0) {
    return `<div class="dashboard-empty-state">No submissions for this activity yet.</div>`;
  }

  return (
    `<div class="dashboard-distribution-chart">` +
    distributionEntries
      .map(([answer, count]) => {
        const percentage =
          totalSubmissions > 0
            ? Math.round((count / totalSubmissions) * 100)
            : 0;

        return (
          `<div class="dashboard-distribution-row">` +
          `<div class="dashboard-distribution-label">${answer}</div>` +
          `<div class="dashboard-distribution-bar-track">` +
          `<div class="dashboard-distribution-bar-fill" style="width:${percentage}%"></div>` +
          `</div>` +
          `<div class="dashboard-distribution-value">${count} · ${percentage}%</div>` +
          `</div>`
        );
      })
      .join("") +
    `</div>`
  );
}
