import { PollActivityStateSummary } from "../../../src/shared/ws/connect.js";
import { PollAggregateMessage } from "../../../src/shared/ws/poll.js";

export function renderLatestPollAggregate(
  targetElement: HTMLElement,
  message: PollAggregateMessage,
) {
  renderPollAggregateSummaryList(targetElement, [
    {
      activityId: message.payload.activityId,
      totalSubmissions: message.payload.totalSubmissions,
      distribution: message.payload.distribution,
      updatedAt: message.payload.updatedAt,
    },
  ]);
}

export function renderPollAggregateSummaryList(
  targetElement: HTMLElement,
  summaries: PollActivityStateSummary[],
) {
  if (summaries.length === 0) {
    targetElement.textContent = "No poll aggregate received yet.";
    return;
  }

  const blocks = summaries.map((summary) => {
    const sortedDistributedEntries = Object.entries(summary.distribution).sort(
      ([leftAnswer], [rightAnswer]) => leftAnswer.localeCompare(rightAnswer),
    );

    const distributionText =
      sortedDistributedEntries.length === 0
        ? "No submissions yet"
        : sortedDistributedEntries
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
