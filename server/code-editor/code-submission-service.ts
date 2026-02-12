import { CodeSubmissionAckMessage } from "../../src/shared/ws/code-editor.js";
import { CodeSubmissionStore } from "./code-submission-store.js";

export class CodeSubmissionService {
  constructor(private readonly codeSubmissionStore: CodeSubmissionStore) {}

  submitCode(
    activityId: string,
    connectionId: string,
    code: string,
  ): CodeSubmissionAckMessage {
    const submissionRecord = this.codeSubmissionStore.storeSubmission(
      activityId,
      connectionId,
      code,
    );
    return {
      type: "code_submission_ack",
      payload: {
        activityId: submissionRecord.activityId,
        submittedAt: submissionRecord.submittedAt,
      },
    };
  }
}
