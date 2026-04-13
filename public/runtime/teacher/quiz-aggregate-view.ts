import { QuizActivityStateSummary } from "../../../src/shared/ws/connect.js";
import type { QuizAggregateMessage } from "../../../src/shared/ws/quiz.js";
import { formatMessage } from "../i18n/format-message.js";
import messages from "../messages/teacher-panels.json";

export function renderLatestQuizAggregate(
  targetElement: HTMLElement,
  message: QuizAggregateMessage,
) {
  renderQuizAggregatesSummaryList(targetElement, [
    {
      activityId: message.payload.activityId,
      totalSubmissions: message.payload.totalSubmissions,
      distribution: message.payload.distribution,
      updatedAt: message.payload.updatedAt,
    },
  ]);
}

export function renderQuizAggregatesSummaryList(
  targetElement: HTMLElement,
  summaries: QuizActivityStateSummary[],
) {
  if (summaries.length === 0) {
    targetElement.textContent = messages.quizAggregates.empty;
    return;
  }

  const blocks = summaries.map((summary) => {
    const sortedDistributionEntries = Object.entries(summary.distribution).sort(
      ([leftAnswer], [rightAnswer]) => leftAnswer.localeCompare(rightAnswer),
    );

    const distributionText =
      sortedDistributionEntries.length === 0
        ? messages.quizAggregates.noSubmissions
        : sortedDistributionEntries
            .map(([answer, count]) =>
              formatMessage(messages.quizAggregates.distributionEntry, {
                answer,
                count,
              }),
            )
            .join("\n");

    return formatMessage(messages.quizAggregates.summary, {
      activityId: summary.activityId,
      totalSubmissions: summary.totalSubmissions,
      updatedAt: new Date(summary.updatedAt).toLocaleTimeString(),
      distributionText,
    });
  });

  targetElement.textContent = blocks.join("\n\n---\n\n");
}
