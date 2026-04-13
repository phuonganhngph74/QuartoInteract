import type { CodeActivityStateSummary } from "../../../src/shared/ws/code-editor.js";
import type {
  PollActivityStateSummary,
  QuizActivityStateSummary,
} from "../../../src/shared/ws/connect.js";
import type { SelectedActivitySummary } from "./activity-navigation.js";
import { formatMessage } from "../i18n/format-message.js";
import messages from "../messages/teacher-panels.json";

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
    chartTitleElement.textContent = messages.activityPanels.emptyTitle;
    chartSubtitleElement.textContent = messages.activityPanels.emptySubtitle;
    chartBodyElement.innerHTML =
      `<div class="dashboard-empty-state">${messages.activityPanels.emptyState}</div>`;
    return;
  }

  if (data.selectedActivity.type === "quiz") {
    const quizSummary =
      data.quizActivities.find(
        (summary) => summary.activityId === data.selectedActivity?.activityId,
      ) ?? null;

    chartTitleElement.textContent = messages.activityPanels.quizTitle;
    chartSubtitleElement.textContent = messages.activityPanels.quizSubtitle;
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

    chartTitleElement.textContent = messages.activityPanels.pollTitle;
    chartSubtitleElement.textContent = messages.activityPanels.pollSubtitle;
    chartBodyElement.innerHTML = renderDistributionChart(
      pollSummary?.distribution ?? {},
      pollSummary?.totalSubmissions ?? 0,
    );
    return;
  }

  chartTitleElement.textContent = messages.activityPanels.codeTitle;
  chartSubtitleElement.textContent = messages.activityPanels.codeSubtitle;
  chartBodyElement.innerHTML =
    `<div class="dashboard-empty-state">` +
    `${messages.activityPanels.codeEmptyState}` +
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
    return `<div class="dashboard-empty-state">${messages.activityPanels.noSubmissions}</div>`;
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
          `<div class="dashboard-distribution-value">${formatMessage(
            messages.activityPanels.distributionValue,
            { count, percentage },
          )}</div>` +
          `</div>`
        );
      })
      .join("") +
    `</div>`
  );
}
