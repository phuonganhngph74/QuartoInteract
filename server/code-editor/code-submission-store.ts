import {
  CodeActivityStateSummary,
  CodeSubmissionPreview,
} from "../../src/shared/ws/code-editor.js";

import type { PeerSolutionPreview } from "../../src/shared/ws/peer.js";
import { SharedSubmissionPreview } from "../../src/shared/ws/share.js";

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

  getLatestSubmissions(activityId: string): CodeSubmissionRecord[] {
    const activitySubmissions =
      this.submissionsByActivityId.get(activityId) ??
      new Map<string, CodeSubmissionRecord>();
    return Array.from(activitySubmissions.values()).sort(
      (leftRecord, rightRecord) =>
        rightRecord.submittedAt - leftRecord.submittedAt,
    );
  }

  getSubmissionSummary(activityId: string): CodeActivityStateSummary {
    const latestSubmissions = this.getLatestSubmissions(activityId);
    const previewItems = latestSubmissions
      .slice(0, 5)
      .map((submissionRecord) => this.createTeacherPreview(submissionRecord));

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

  getPeerSolutionPreviews(
    activityId: string,
    excludeConnectionId: string,
    limit = 3,
  ): PeerSolutionPreview[] {
    const latestSubmissions = this.getLatestSubmissions(activityId)
      .filter(
        (submissionRecord) =>
          submissionRecord.connectionId !== excludeConnectionId,
      )
      .slice(0, limit);
    return latestSubmissions.map((submissionRecord, index) => ({
      label: `Peer Solution ${index + 1}`,
      submittedAt: submissionRecord.submittedAt,
      codePreview: this.createCodePreview(submissionRecord.code, 8, 320),
    }));
  }

  getSharedSubmissionPreview(
    activityId: string,
    submittedId: string,
  ): SharedSubmissionPreview | null {
    const activitySubmissions =
      this.submissionsByActivityId.get(activityId) ??
      new Map<string, CodeSubmissionRecord>();
    const matchingSubmission = activitySubmissions.get(submittedId);

    if (!matchingSubmission) {
      return null;
    }

    return {
      submittedId: matchingSubmission.connectionId,
      submittedAt: matchingSubmission.submittedAt,
      codePreview: this.createCodePreview(matchingSubmission.code, 20, 1000),
    };
  }

  private createTeacherPreview(
    submissionRecord: CodeSubmissionRecord,
  ): CodeSubmissionPreview {
    return {
      submittedId: submissionRecord.connectionId,
      submittedAt: submissionRecord.submittedAt,
      codePreview: this.createCodePreview(submissionRecord.code, 4, 220),
    };
  }

  private createCodePreview(
    code: string,
    maxLines: number,
    maxLength: number,
  ): string {
    const normalizedCode = code.trim();
    const firstLines = normalizedCode.split("\n").slice(0, maxLines).join("\n");

    return firstLines.length > maxLength
      ? `${firstLines.slice(0, maxLength)}...`
      : firstLines;
  }
}
