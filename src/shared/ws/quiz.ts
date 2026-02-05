export interface QuizAnswerPayload {
  activityId: string;
  answer: string;
}

export interface QuizAnswerMessage {
  type: "quiz_answer";
  payload: QuizAnswerPayload;
}

export interface QuizSubmissionAckMessage {
  type: "quiz_submission_ack";
  payload: {
    activityId: string;
    answer: string;
    submittedAt: number;
  };
}

export interface QuizAggregateMessage {
  type: "quiz_aggregate";
  payload: {
    activityId: string;
    totalSubmissions: number;
    distribution: Record<string, number>;
    updatedAt: number;
  };
}

export interface QuizRevealUpdatePayload {
  activityId: string;
  revealed: boolean;
}

export interface QuizRevealStatePayload {
  activityId: string;
  revealed: boolean;
  updatedAt: number;
}

export interface QuizRevealUpdateMessage {
  type: "quiz_reveal_update";
  payload: QuizRevealUpdatePayload;
}

export interface QuizRevealStateMessage {
  type: "quiz_reveal_state";
  payload: QuizRevealStatePayload;
}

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

  return (
    typeof payload.activityId === "string" &&
    payload.activityId.length > 0 &&
    typeof payload.answer === "string"
  );
}

export function isQuizRevealUpdateMessage(
  value: unknown,
): value is QuizRevealUpdateMessage {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const candidate = value as Partial<QuizRevealUpdateMessage>;
  if (candidate.type !== "quiz_reveal_update") {
    return false;
  }

  if (typeof candidate.payload !== "object" || candidate.payload === null) {
    return false;
  }

  const payload = candidate.payload as Partial<QuizRevealUpdatePayload>;

  return (
    typeof payload.activityId === "string" &&
    payload.activityId.length > 0 &&
    typeof payload.revealed === "boolean"
  );
}
