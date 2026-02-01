export interface PollAnswerPayload {
  activityId: string;
  answer: string;
}

export interface PollAnswerMessage {
  type: "poll_answer";
  payload: PollAnswerPayload;
}

export interface PollSubmissionAckPayload {
  activityId: string;
  answer: string;
  submittedAt: number;
}

export interface PollSubmissionAckPayload {
  activityId: string;
  answer: string;
  submittedAt: number;
}

export interface PollSubmissionAckMessage {
  type: "poll_submission_ack";
  payload: PollSubmissionAckPayload;
}

export interface PollAggregatePayload {
  activityId: string;
  totalSubmissions: number;
  distribution: Record<string, number>;
  updatedAt: number;
}

export interface PollAggregateMessage {
  type: "poll_aggregate";
  payload: PollAggregatePayload;
}

export function isPollAnswerMessage(
  value: unknown,
): value is PollAnswerMessage {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const candidate = value as Partial<PollAnswerMessage>;

  if (candidate.type !== "poll_answer") {
    return false;
  }

  if (typeof candidate.payload !== "object" || candidate.payload === null) {
    return false;
  }

  const payload = candidate.payload as Partial<PollAnswerPayload>;

  return (
    typeof payload.activityId === "string" &&
    payload.activityId.length > 0 &&
    typeof payload.answer === "string" &&
    payload.answer.length > 0
  );
}
