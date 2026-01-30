import { QuizActivityStateSummary } from "../../../src/shared/ws/connect.js";
import type { QuizAggregateMessage } from "../../../src/shared/ws/quiz.js";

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
    targetElement.textContent = "No quiz aggregates available.";
    return;
  }

  const blocks = summaries.map((summary) => {
    const sortedDistributionEntries = Object.entries(summary.distribution).sort(
      ([leftAnswer], [rightAnswer]) => leftAnswer.localeCompare(rightAnswer),
    );

    const distributionText =
      sortedDistributionEntries.length === 0
        ? "No submissions yet."
        : sortedDistributionEntries
            .map(([answer, count]) => `${answer}: ${count}`)
            .join("\n");

    return (
      `Activity: ${summary.activityId}\n` +
      `Total submissions: ${summary.totalSubmissions}\n` +
      `Updated at: ${new Date(summary.updatedAt).toLocaleTimeString()}\n\n` +
      `${distributionText}`
    );
  });

  targetElement.textContent = blocks.join("\n\n---\n\n");
}
