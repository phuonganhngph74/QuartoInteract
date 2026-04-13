import {
  CodeActivityStateSummary,
  CodeResultPayload,
  CodeSubmissionPreview,
} from "../../src/shared/ws/code-editor.js";

import type {
  PeerIdentityMode,
  PeerSolutionPreview,
} from "../../src/shared/ws/peer.js";
import { SharedSubmissionPreview } from "../../src/shared/ws/share.js";

export interface CodeSubmissionRecord {
  activityId: string;
  connectionId: string;
  code: string;
  submittedAt: number;
  latestResult: CodeResultPayload | null;
}

type SubmissionMap = Map<string, CodeSubmissionRecord>;

export interface PeerPreviewOptions {
  mode: PeerIdentityMode;
  resolvePseudonym(connectionId: string): string;
  limit?: number;
}

export class CodeSubmissionStore {
  private readonly submissionsByActivityId = new Map<string, SubmissionMap>();

  resetActivity(activityId: string): void {
    this.submissionsByActivityId.delete(activityId);
  }

  resetAll(): void {
    this.submissionsByActivityId.clear();
  }

  storeSubmission(
    activityId: string,
    connectionId: string,
    code: string,
    latestResult: CodeResultPayload | null,
  ): CodeSubmissionRecord {
    const activitySubmissions =
      this.submissionsByActivityId.get(activityId) ??
      new Map<string, CodeSubmissionRecord>();
    const submissionRecord: CodeSubmissionRecord = {
      activityId,
      connectionId,
      code,
      submittedAt: Date.now(),
      latestResult,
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
      .slice(0, 20)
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
    options: PeerPreviewOptions,
  ): PeerSolutionPreview[] {
    const eligibleSubmissions = this.getLatestSubmissions(activityId).filter(
      (submissionRecord) => submissionRecord.connectionId !== excludeConnectionId,
    );
    const selectedSubmissions = pickRandomItems(
      eligibleSubmissions,
      options.limit ?? 2,
    );

    return selectedSubmissions.map((submissionRecord, index) => ({
      label:
        options.mode === "anonymous"
          ? `Peer ${index + 1}`
          : options.resolvePseudonym(submissionRecord.connectionId),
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
    const latestResult = submissionRecord.latestResult;
    const passedCount =
      latestResult?.tests.filter((testResult) => testResult.passed).length ?? 0;
    const failedCount =
      latestResult?.tests.filter((testResult) => !testResult.passed).length ??
      0;

    return {
      submittedId: submissionRecord.connectionId,
      submittedAt: submissionRecord.submittedAt,
      codePreview: this.createCodePreview(submissionRecord.code, 6, 420),
      compiled: latestResult?.compiled ?? false,
      passed:
        !!latestResult &&
        latestResult.compiled &&
        !latestResult.runtimeError &&
        !latestResult.timeout &&
        failedCount === 0,
      passedCount,
      failedCount,
      compilationError: latestResult?.compilationError,
      runtimeError: latestResult?.runtimeError,
      timeout: latestResult?.timeout,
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

function pickRandomItems<T>(items: T[], limit: number): T[] {
  if (items.length <= limit) {
    return items;
  }

  const shuffledItems = [...items];

  for (let currentIndex = shuffledItems.length - 1; currentIndex > 0; currentIndex -= 1) {
    const randomIndex = Math.floor(Math.random() * (currentIndex + 1));
    const currentItem = shuffledItems[currentIndex]!;
    const randomItem = shuffledItems[randomIndex]!;
    shuffledItems[currentIndex] = randomItem;
    shuffledItems[randomIndex] = currentItem;
  }

  return shuffledItems.slice(0, limit);
}
