import type {
  QuizAggregateMessage,
  QuizSubmissionAckMessage,
} from "../../src/shared/ws/quiz.js";
import { QuizStore } from "./quiz-store.js";

export interface QuizSubmissionResult {
  submissionAckMessage: QuizSubmissionAckMessage;
  quizAggregateMessage: QuizAggregateMessage;
}

export class QuizService {
  constructor(private readonly quizStore: QuizStore) {}

  submitAnswer(
    activityId: string,
    connectionId: string,
    answer: string,
  ): QuizSubmissionResult {
    const aggregateSnapshot = this.quizStore.submitAnswer(
      activityId,
      connectionId,
      answer,
    );
    const submissionAckMessage: QuizSubmissionAckMessage = {
      type: "quiz_submission_ack",
      payload: {
        activityId,
        answer,
        submittedAt: Date.now(),
      },
    };

    const quizAggregateMessage: QuizAggregateMessage = {
      type: "quiz_aggregate",
      payload: {
        activityId: aggregateSnapshot.activityId,
        totalSubmissions: aggregateSnapshot.totalSubmissions,
        distribution: aggregateSnapshot.distribution,
        updatedAt: aggregateSnapshot.updatedAt,
      },
    };

    return {
      submissionAckMessage,
      quizAggregateMessage,
    };
  }
}
