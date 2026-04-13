import type {
  ActivityStateSummary,
  PollActivityStateSummary,
  QuizActivityStateSummary,
} from "../../src/shared/ws/connect.js";
import type { PollAggregateMessage } from "../../src/shared/ws/poll.js";
import type { QuizAggregateMessage } from "../../src/shared/ws/quiz.js";
import type { PinnedSubmissionStateMessage } from "../../src/shared/ws/share.js";
import { renderHighlightedJavaCode } from "./code-editor/highlight-code.js";
import { formatMessage } from "./i18n/format-message.js";
import messages from "./messages/teacher-slide-runtime.json";
import { escapeHtml } from "./utils/escape-html.js";

export function initializeTeacherSlideRuntime(): void {
  document.documentElement.dataset.qiTeacherSlideMode = "true";
}

export function renderTeacherSlidePollAggregate(
  message: PollAggregateMessage,
): void {
  renderTeacherSlideAggregateChart(
    "poll",
    message.payload.activityId,
    message.payload.distribution,
    message.payload.totalSubmissions,
  );
}

export function renderTeacherSlideQuizAggregate(
  message: QuizAggregateMessage,
): void {
  renderTeacherSlideAggregateChart(
    "quiz",
    message.payload.activityId,
    message.payload.distribution,
    message.payload.totalSubmissions,
  );
}

export function renderTeacherSlideQuizSummary(
  summary: QuizActivityStateSummary,
): void {
  renderTeacherSlideAggregateChart(
    "quiz",
    summary.activityId,
    summary.distribution,
    summary.totalSubmissions,
  );
}

export function renderTeacherSlidePollSummary(
  summary: PollActivityStateSummary,
): void {
  renderTeacherSlideAggregateChart(
    "poll",
    summary.activityId,
    summary.distribution,
    summary.totalSubmissions,
  );
}

export function renderTeacherPinnedSubmission(
  message: PinnedSubmissionStateMessage,
): void {
  renderTeacherPinnedSubmissionContent(
    message.payload.activityId,
    message.payload.pinnedSubmission,
  );
}

export function renderTeacherPinnedSubmissionSummary(
  summary: ActivityStateSummary,
): void {
  if (summary.type !== "code") {
    return;
  }

  renderTeacherPinnedSubmissionContent(
    summary.activityId,
    summary.pinnedSubmission,
  );
}

function renderTeacherPinnedSubmissionContent(
  activityId: string,
  pinnedSubmission: PinnedSubmissionStateMessage["payload"]["pinnedSubmission"],
): void {
  const matchingOutputNodes = document.querySelectorAll<HTMLElement>(
    `[data-teacher-slide-kind="pinned-code"][data-qi-activity-id="${activityId}"] [data-teacher-pinned-code-output]`,
  );

  const previewText = pinnedSubmission?.codePreview ?? messages.pinnedSubmission.empty;

  matchingOutputNodes.forEach((outputNode) => {
    if (!pinnedSubmission) {
      outputNode.textContent = previewText;
      return;
    }

    outputNode.innerHTML =
      `<article class="qi-code-collaboration-card qi-code-collaboration-card-share">` +
      `<div class="qi-code-collaboration-card-header">` +
      `<span class="qi-code-collaboration-badge">${messages.pinnedSubmission.badge}</span>` +
      `<strong>${messages.pinnedSubmission.title}</strong>` +
      `<span>${new Date(
        pinnedSubmission.submittedAt,
      ).toLocaleTimeString()}</span>` +
      `</div>` +
      renderHighlightedJavaCode(pinnedSubmission.codePreview) +
      `</article>`;
  });
}

function renderTeacherSlideAggregateChart(
  kind: "quiz" | "poll",
  activityId: string,
  distribution: Record<string, number>,
  totalSubmissions: number,
): void {
  const matchingChartNodes = document.querySelectorAll<HTMLElement>(
    `[data-teacher-slide-kind="${kind}-chart"][data-qi-activity-id="${activityId}"] [data-teacher-${kind}-chart]`,
  );

  const distributionEntries = Object.entries(distribution).sort(
    (leftEntry, rightEntry) => rightEntry[1] - leftEntry[1],
  );

  const emptyLabel =
    kind === "quiz" ? messages.quiz.empty : messages.poll.empty;
  const chartHtml =
    distributionEntries.length === 0
      ? `<div class="qi-teacher-chart-empty">${emptyLabel || messages.chart.empty}</div>`
      : distributionEntries
          .map(([answer, count], index) => {
            const percentage =
              totalSubmissions > 0
                ? Math.round((count / totalSubmissions) * 100)
                : 0;

            return (
              `<article class="qi-teacher-chart-row qi-teacher-chart-row-${kind}${
                index === 0 ? " qi-teacher-chart-row-top" : ""
              }">` +
              `<div class="qi-teacher-chart-row-head">` +
              `<div class="qi-teacher-chart-row-label">${escapeHtml(answer)}</div>` +
              `<div class="qi-teacher-chart-row-value">${formatMessage(
                messages.chart.meta,
                { count, percentage },
              )}</div>` +
              `</div>` +
              `<div class="qi-teacher-chart-track">` +
              `<div class="qi-teacher-chart-fill qi-teacher-chart-fill-${kind}" style="--qi-chart-value:${percentage}%;--qi-chart-delay:${index * 90}ms;"></div>` +
              `</div>` +
              `</article>`
            );
          })
          .join("");

  matchingChartNodes.forEach((chartNode) => {
    chartNode.innerHTML =
      `<div class="qi-teacher-chart qi-teacher-chart-${kind}">` +
      `<div class="qi-teacher-chart-summary">${formatMessage(
        messages.chart.responses,
        { count: totalSubmissions },
      )}</div>` +
      chartHtml +
      `</div>`;
  });
}
