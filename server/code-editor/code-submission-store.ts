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
}
