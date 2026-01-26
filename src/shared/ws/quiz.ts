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

export function isQuizAnswerMessage(value: unknown): value is QuizAnswerMessage {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const candidate = value as Partial<QuizAnswerMessage>;
  if (candidate.type !== "quiz_answer") {
    return false;
  }

  if (typeof candidate.payload !== "object" || candidate.payload === null) {
    return false;
  }

  const payload = candidate.payload as Partial<QuizAnswerPayload>;

  if (typeof payload.activityId !== "string") {
    return false;
  }

  if (typeof payload.answer !== "string") {
    return false;
  }

  return true;
}
