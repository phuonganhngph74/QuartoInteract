import { PollActivityStateSummary } from "../../../src/shared/ws/connect.js";
import { PollAggregateMessage } from "../../../src/shared/ws/poll.js";
import { formatMessage } from "../i18n/format-message.js";
import messages from "../messages/teacher-panels.json";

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
    targetElement.textContent = messages.pollAggregates.empty;
    return;
  }

  const blocks = summaries.map((summary) => {
    const sortedDistributedEntries = Object.entries(summary.distribution).sort(
      ([leftAnswer], [rightAnswer]) => leftAnswer.localeCompare(rightAnswer),
    );

    const distributionText =
      sortedDistributedEntries.length === 0
        ? messages.pollAggregates.noSubmissions
        : sortedDistributedEntries
            .map(([answer, count]) =>
              formatMessage(messages.pollAggregates.distributionEntry, {
                answer,
                count,
              }),
            )
            .join("\n");

    return formatMessage(messages.pollAggregates.summary, {
      activityId: summary.activityId,
      totalSubmissions: summary.totalSubmissions,
      updatedAt: new Date(summary.updatedAt).toLocaleTimeString(),
      distributionText,
    });
  });

  targetElement.textContent = blocks.join("\n\n---\n\n");
}
