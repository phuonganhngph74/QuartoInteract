import {
  PollAggregateMessage,
  PollSubmissionAckMessage,
} from "../../src/shared/ws/poll.js";
import { PollStore } from "./poll-store.js";

export interface PollSubmissionResult {
  submissionAckMessage: PollSubmissionAckMessage;
  pollAggregateMessage: PollAggregateMessage;
}

export class PollService {
  constructor(private readonly pollStore: PollStore) {}

  submitAnswer(
    activityId: string,
    connectionId: string,
    answer: string,
  ): PollSubmissionResult {
    const aggregateSnapshot = this.pollStore.submitAnswer(
      activityId,
      connectionId,
      answer,
    );

    const submissionAckMessage: PollSubmissionAckMessage = {
      type: "poll_submission_ack",
      payload: {
        activityId,
        answer,
        submittedAt: Date.now(),
      },
    };

    const pollAggregateMessage: PollAggregateMessage = {
      type: "poll_aggregate",
      payload: {
        activityId: aggregateSnapshot.activityId,
        totalSubmissions: aggregateSnapshot.totalSubmissions,
        distribution: aggregateSnapshot.distribution,
        updatedAt: aggregateSnapshot.updatedAt,
      },
    };

    return {
      submissionAckMessage,
      pollAggregateMessage,
    };
  }
}
