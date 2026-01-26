import type { QuizAggregateMessage } from "../../../src/shared/ws/quiz.js";

export function renderLatestQuizAggregate(
  targetElement: HTMLElement,
  message: QuizAggregateMessage,
) {
  const { activityId, totalSubmissions, distribution, updatedAt } =
    message.payload;

  const sortedDistributionEntries = Object.entries(distribution).sort(
    ([leftAnswer], [rightAnswer]) => leftAnswer.localeCompare(rightAnswer),
  );

  const distributionText =
    sortedDistributionEntries.length === 0
      ? "No submissions yet."
      : sortedDistributionEntries
          .map(([answer, count]) => `${answer}: ${count}`)
          .join("\n");

  targetElement.textContent =
    `Activity: ${activityId}\n` +
    `Total submissions: ${totalSubmissions}\n` +
    `Updated at: ${new Date(updatedAt).toLocaleTimeString()}\n\n` +
    `${distributionText}`;
}
