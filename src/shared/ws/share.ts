export interface SharedSubmissionPreview {
  submittedId: string;
  submittedAt: number;
  codePreview: string;
}

export type PinSubmissionAction = "pin" | "clear";

export interface PinSubmissionUpdatePayload {
  activityId: string;
  action: PinSubmissionAction;
  submittedId: string;
}

export interface PinSubmissionUpdateMessage {
  type: "pin_submission_update";
  payload: PinSubmissionUpdatePayload;
}

export interface PinnedSubmissionStatePayload {
  activityId: string;
  pinnedSubmission: SharedSubmissionPreview | null;
  updatedAt: number;
}

export interface PinnedSubmissionStateMessage {
  type: "pinned_submission_state";
  payload: PinnedSubmissionStatePayload;
}

export function isPinSubmissionUpdateMessage(
  value: unknown,
): value is PinSubmissionUpdateMessage {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const candidate = value as Partial<PinSubmissionUpdateMessage>;
  if (candidate.type !== "pin_submission_update") {
    return false;
  }

  if (typeof candidate.payload !== "object" || candidate.payload === null) {
    return false;
  }

  const payload = candidate.payload as Partial<PinSubmissionUpdatePayload>;

  if (
    typeof payload.activityId !== "string" ||
    payload.activityId.length === 0
  ) {
    return false;
  }

  if (payload.action !== "pin" && payload.action !== "clear") {
    return false;
  }

  if (
    payload.submittedId !== undefined &&
    typeof payload.submittedId !== "string"
  ) {
    return false;
  }

  if (payload.action === "pin") {
    return (
      typeof payload.submittedId === "string" && payload.submittedId.length > 0
    );
  }

  return true;
}
