export interface CodeRunPayload {
  activityId: string;
  code: string;
}

export interface CodeRunMessage {
  type: "code_run";
  payload: CodeRunPayload;
}

export interface CodeSubmitPayload {
  activityId: string;
  code: string;
}

export interface CodeSubmitMessage {
  type: "code_submit";
  payload: CodeSubmitPayload;
}

export interface CodeTestResult {
  name: string;
  passed: boolean;
  expected: string;
  actual: string;
}

export interface CodeResultPayload {
  activityId: string;
  compiled: boolean;
  compilationError?: string;
  runtimeError?: string;
  timeout?: boolean;
  tests: CodeTestResult[];
  receivedAt: number;
}

export interface CodeResultMessage {
  type: "code_result";
  payload: CodeResultPayload;
}

export interface CodeSubmissionAckPayload {
  activityId: string;
  submittedAt: number;
}

export interface CodeSubmissionAckMessage {
  type: "code_submission_ack";
  payload: CodeSubmissionAckPayload;
}

export interface CodeSubmissionPreview {
  submittedId: string;
  submittedAt: number;
  codePreview: string;
  compiled: boolean;
  passed: boolean;
  passedCount: number;
  failedCount: number;
  compilationError?: string;
  runtimeError?: string;
  timeout?: boolean;
}

export interface CodeActivityStateSummary {
  activityId: string;
  totalSubmissions: number;
  latestSubmissions: CodeSubmissionPreview[];
  updatedAt: number;
}

export interface CodeSubmissionUpdateMessage {
  type: "code_submission_update";
  payload: CodeActivityStateSummary;
}

export function isCodeRunMessage(value: unknown): value is CodeRunMessage {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const candidate = value as Partial<CodeRunMessage>;

  if (candidate.type !== "code_run") {
    return false;
  }

  if (typeof candidate.payload !== "object" || candidate.payload === null) {
    return false;
  }

  const payload = candidate.payload as Partial<CodeRunPayload>;

  return (
    typeof payload.activityId === "string" &&
    payload.activityId.length > 0 &&
    typeof payload.code === "string"
  );
}

export function isCodeSubmitMessage(
  value: unknown,
): value is CodeSubmitMessage {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const candidate = value as Partial<CodeSubmitMessage>;

  if (candidate.type !== "code_submit") {
    return false;
  }

  if (typeof candidate.payload !== "object" || candidate.payload === null) {
    return false;
  }

  const payload = candidate.payload as Partial<CodeSubmitPayload>;

  return (
    typeof payload.activityId === "string" &&
    payload.activityId.length > 0 &&
    typeof payload.code === "string"
  );
}
