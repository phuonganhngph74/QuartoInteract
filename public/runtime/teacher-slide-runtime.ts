import type {
  PollActivityStateSummary,
  QuizActivityStateSummary,
} from "../../src/shared/ws/connect.js";
import type { PollAggregateMessage } from "../../src/shared/ws/poll.js";
import type { QuizAggregateMessage } from "../../src/shared/ws/quiz.js";
import type { PinnedSubmissionStateMessage } from "../../src/shared/ws/share.js";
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
  const matchingOutputNodes = document.querySelectorAll<HTMLElement>(
    `[data-teacher-slide-kind="pinned-code"][data-qi-activity-id="${message.payload.activityId}"] [data-teacher-pinned-code-output]`,
  );

  const previewText =
    message.payload.pinnedSubmission?.codePreview ??
    messages.pinnedSubmission.empty;

  matchingOutputNodes.forEach((outputNode) => {
    if (!message.payload.pinnedSubmission) {
      outputNode.textContent = previewText;
      return;
    }

    outputNode.innerHTML =
      `<article class="qi-code-collaboration-card qi-code-collaboration-card-share">` +
      `<div class="qi-code-collaboration-card-header">` +
      `<span class="qi-code-collaboration-badge">${messages.pinnedSubmission.badge}</span>` +
      `<strong>${messages.pinnedSubmission.title}</strong>` +
      `<span>${new Date(
        message.payload.pinnedSubmission.submittedAt,
      ).toLocaleTimeString()}</span>` +
      `</div>` +
      `<code>${escapeHtml(message.payload.pinnedSubmission.codePreview)}</code>` +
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
      ? `<div>${emptyLabel || messages.chart.empty}</div>`
      : distributionEntries
          .map(([answer, count]) => {
            const percentage =
              totalSubmissions > 0
                ? Math.round((count / totalSubmissions) * 100)
                : 0;

            return (
              '<div class="qi-teacher-poll-bar">' +
              `<div class="qi-teacher-poll-bar-label">${escapeHtml(answer)}</div>` +
              '<div class="qi-teacher-poll-bar-track">' +
              `<div class="qi-teacher-poll-bar-fill" style="width:${percentage}%;"></div>` +
              "</div>" +
              `<div class="qi-teacher-poll-bar-meta">${formatMessage(
                messages.chart.meta,
                { count, percentage },
              )}</div>` +
              "</div>"
            );
          })
          .join("");

  matchingChartNodes.forEach((chartNode) => {
    chartNode.innerHTML = chartHtml;
  });
}
