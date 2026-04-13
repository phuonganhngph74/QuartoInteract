import type { PollAggregateMessage } from "../../src/shared/ws/poll.js";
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
  const matchingChartNodes = document.querySelectorAll<HTMLElement>(
    `[data-teacher-slide-kind="poll-chart"][data-qi-activity-id="${message.payload.activityId}"] [data-teacher-poll-chart]`,
  );

  const distributionEntries = Object.entries(message.payload.distribution).sort(
    (leftEntry, rightEntry) => rightEntry[1] - leftEntry[1],
  );

  const chartHtml =
    distributionEntries.length === 0
      ? `<div>${messages.poll.empty}</div>`
      : distributionEntries
          .map(([answer, count]) => {
            const percentage =
              message.payload.totalSubmissions > 0
                ? Math.round((count / message.payload.totalSubmissions) * 100)
                : 0;

            return (
              '<div class="qi-teacher-poll-bar">' +
              `<div class="qi-teacher-poll-bar-label">${answer}</div>` +
              '<div class="qi-teacher-poll-bar-track">' +
              `<div class="qi-teacher-poll-bar-fill" style="width:${percentage}%;"></div>` +
              "</div>" +
              `<div class="qi-teacher-poll-bar-meta">${formatMessage(
                messages.poll.meta,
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
