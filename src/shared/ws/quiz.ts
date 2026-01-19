import { BaseMessage } from "./base.js";

export interface QuizAnswerPayload {
  activityId: string;
  answer: string;
}

export type QuizAnswerMessage = BaseMessage<"quiz_answer", QuizAnswerPayload>;

export type QuizSubmissionAckMessage = BaseMessage<
  "quiz_submission_ack",
  {
    activityId: string;
    answer: string;
    submittedAt: number;
  }
>;

export type QuizAggregateMessage = BaseMessage<
  "quiz_aggregate",
  {
    activityId: string;
    totalSubmissions: number;
    distribution: Record<string, number>;
    updatedAt: number;
  }
>;