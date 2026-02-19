import {
  CodeActivityStateSummary,
  CodeSubmissionPreview,
} from "../../src/shared/ws/code-editor.js";

export interface CodeSubmissionRecord {
  activityId: string;
  connectionId: string;
  code: string;
  submittedAt: number;
}

type SubmissionMap = Map<string, CodeSubmissionRecord>;

export class CodeSubmissionStore {
  private readonly submissionsByActivityId = new Map<string, SubmissionMap>();

  storeSubmission(
    activityId: string,
    connectionId: string,
    code: string,
  ): CodeSubmissionRecord {
    const activitySubmissions =
      this.submissionsByActivityId.get(activityId) ??
      new Map<string, CodeSubmissionRecord>();
    const submissionRecord: CodeSubmissionRecord = {
      activityId,
      connectionId,
      code,
      submittedAt: Date.now(),
    };

    activitySubmissions.set(connectionId, submissionRecord);
    this.submissionsByActivityId.set(activityId, activitySubmissions);

    return submissionRecord;
  }

  getLatestSubmission(activityId: string): CodeSubmissionRecord[] {
    const activitySubmissions =
      this.submissionsByActivityId.get(activityId) ??
      new Map<string, CodeSubmissionRecord>();
    return Array.from(activitySubmissions.values()).sort(
      (leftRecord, rightRecord) =>
        rightRecord.submittedAt - leftRecord.submittedAt,
    );
  }

  getSubmissionSummary(activityId: string): CodeActivityStateSummary {
    const latestSubmissions = this.getLatestSubmission(activityId);
    const previewItems = latestSubmissions
      .slice(0, 5)
      .map((submissionRecord) => this.createPreview(submissionRecord));

    return {
      activityId,
      totalSubmissions: latestSubmissions.length,
      latestSubmissions: previewItems,
      updatedAt: latestSubmissions[0]?.submittedAt ?? Date.now(),
    };
  }

  getAllSubmissionSummaries(): CodeActivityStateSummary[] {
    return Array.from(this.submissionsByActivityId.keys())
      .map((activityId) => this.getSubmissionSummary(activityId))
      .sort((leftSummary, rightSummary) =>
        leftSummary.activityId.localeCompare(rightSummary.activityId),
      );
  }

  private createPreview(
    submissionRecord: CodeSubmissionRecord,
  ): CodeSubmissionPreview {
    const normalizedCode = submissionRecord.code.trim();
    const firstLines = normalizedCode.split("\n").slice(0, 4).join("\n");
    const codePreview =
      firstLines.length > 220 ? `${firstLines.slice(0, 220)}...` : firstLines;
    return {
      submittedId: submissionRecord.connectionId,
      submittedAt: submissionRecord.submittedAt,
      codePreview,
    };
  }
}
