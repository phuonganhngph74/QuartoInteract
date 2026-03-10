import {
  CodeResultPayload,
  type CodeSubmissionAckMessage,
  type CodeSubmissionUpdateMessage,
} from "../../src/shared/ws/code-editor.js";
import { CodeSubmissionStore } from "./code-submission-store.js";

export interface CodeSubmissionResult {
  submissionAckMessage: CodeSubmissionAckMessage;
  submissionUpdateMessage: CodeSubmissionUpdateMessage;
}

export class CodeSubmissionService {
  constructor(private readonly codeSubmissionStore: CodeSubmissionStore) {}

  submitCode(
    activityId: string,
    connectionId: string,
    code: string,
    latestResult: CodeResultPayload,
  ): CodeSubmissionResult {
    const submissionRecord = this.codeSubmissionStore.storeSubmission(
      activityId,
      connectionId,
      code,
      latestResult,
    );

    const submissionSummary =
      this.codeSubmissionStore.getSubmissionSummary(activityId);

    const submissionAckMessage: CodeSubmissionAckMessage = {
      type: "code_submission_ack",
      payload: {
        activityId,
        submittedAt: submissionRecord.submittedAt,
      },
    };

    const submissionUpdateMessage: CodeSubmissionUpdateMessage = {
      type: "code_submission_update",
      payload: submissionSummary,
    };

    return {
      submissionAckMessage,
      submissionUpdateMessage,
    };
  }
}
