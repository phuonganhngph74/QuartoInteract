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
type SubmissionOutcome = "pass_all" | "partial_fail" | "hard_fail";
type HardFailReason =
  | "compilation_error"
  | "runtime_error"
  | "timeout"
  | "missing_result";

interface SubmissionEvaluation {
  failedCount: number;
  hardFailReason: HardFailReason | null;
  outcome: SubmissionOutcome;
  passedCount: number;
}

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
    const latestSubmissions = this.getLatestSubmissions(activityId);
    const requesterSubmission = latestSubmissions.find(
      (submissionRecord) => submissionRecord.connectionId === excludeConnectionId,
    );
    const requesterEvaluation = evaluateSubmission(requesterSubmission ?? null);
    const peerGroups = buildPeerGroups(latestSubmissions);
    const requesterGroup =
      peerGroups.find((group) =>
        group.some(
          (submissionRecord) =>
            submissionRecord.connectionId === excludeConnectionId,
        ),
      ) ?? [];
    const selectedSubmissions = requesterGroup
      .filter((submissionRecord) => submissionRecord.connectionId !== excludeConnectionId)
      .sort((leftSubmission, rightSubmission) =>
        comparePeerCandidates(
          leftSubmission,
          rightSubmission,
          requesterSubmission ?? null,
          requesterEvaluation,
        ),
      )
      .slice(0, options.limit ?? 2);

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

function comparePeerCandidates(
  leftSubmission: CodeSubmissionRecord,
  rightSubmission: CodeSubmissionRecord,
  requesterSubmission: CodeSubmissionRecord | null,
  requesterEvaluation: SubmissionEvaluation,
): number {
  const leftEvaluation = evaluateSubmission(leftSubmission);
  const rightEvaluation = evaluateSubmission(rightSubmission);
  const requesterPreferences = getOutcomePreferences(requesterEvaluation.outcome);
  const leftPreferenceIndex = requesterPreferences.indexOf(leftEvaluation.outcome);
  const rightPreferenceIndex = requesterPreferences.indexOf(rightEvaluation.outcome);

  if (leftPreferenceIndex !== rightPreferenceIndex) {
    return leftPreferenceIndex - rightPreferenceIndex;
  }

  if (leftEvaluation.outcome === "pass_all" && rightEvaluation.outcome === "pass_all") {
    return comparePassCandidates(leftSubmission, rightSubmission);
  }

  if (
    leftEvaluation.outcome === "partial_fail" &&
    rightEvaluation.outcome === "partial_fail"
  ) {
    return comparePartialFailCandidates(
      leftSubmission,
      leftEvaluation,
      rightSubmission,
      rightEvaluation,
      requesterEvaluation,
    );
  }

  if (
    leftEvaluation.outcome === "hard_fail" &&
    rightEvaluation.outcome === "hard_fail"
  ) {
    return compareHardFailCandidates(
      leftSubmission,
      leftEvaluation,
      rightSubmission,
      rightEvaluation,
      requesterEvaluation,
    );
  }

  if (
    leftEvaluation.outcome === "partial_fail" &&
    rightEvaluation.outcome === "hard_fail"
  ) {
    return compareCrossOutcomeCandidates(
      leftSubmission,
      leftEvaluation,
      rightSubmission,
      rightEvaluation,
      requesterEvaluation,
    );
  }

  if (
    leftEvaluation.outcome === "hard_fail" &&
    rightEvaluation.outcome === "partial_fail"
  ) {
    return -compareCrossOutcomeCandidates(
      rightSubmission,
      rightEvaluation,
      leftSubmission,
      leftEvaluation,
      requesterEvaluation,
    );
  }

  return compareBySubmissionIdentity(leftSubmission, rightSubmission);
}

function comparePassCandidates(
  leftSubmission: CodeSubmissionRecord,
  rightSubmission: CodeSubmissionRecord,
): number {
  return compareBySubmissionIdentity(leftSubmission, rightSubmission);
}

function comparePartialFailCandidates(
  leftSubmission: CodeSubmissionRecord,
  leftEvaluation: SubmissionEvaluation,
  rightSubmission: CodeSubmissionRecord,
  rightEvaluation: SubmissionEvaluation,
  requesterEvaluation: SubmissionEvaluation,
): number {
  if (requesterEvaluation.outcome === "partial_fail") {
    const leftDifference = Math.abs(
      leftEvaluation.failedCount - requesterEvaluation.failedCount,
    );
    const rightDifference = Math.abs(
      rightEvaluation.failedCount - requesterEvaluation.failedCount,
    );

    if (leftDifference !== rightDifference) {
      return rightDifference - leftDifference;
    }
  }

  if (leftEvaluation.failedCount !== rightEvaluation.failedCount) {
    return leftEvaluation.failedCount - rightEvaluation.failedCount;
  }

  return compareBySubmissionIdentity(leftSubmission, rightSubmission);
}

function compareHardFailCandidates(
  leftSubmission: CodeSubmissionRecord,
  leftEvaluation: SubmissionEvaluation,
  rightSubmission: CodeSubmissionRecord,
  rightEvaluation: SubmissionEvaluation,
  requesterEvaluation: SubmissionEvaluation,
): number {
  if (
    requesterEvaluation.outcome === "hard_fail" &&
    requesterEvaluation.hardFailReason
  ) {
    const leftMatchesReason =
      leftEvaluation.hardFailReason === requesterEvaluation.hardFailReason;
    const rightMatchesReason =
      rightEvaluation.hardFailReason === requesterEvaluation.hardFailReason;

    if (leftMatchesReason !== rightMatchesReason) {
      return leftMatchesReason ? 1 : -1;
    }
  }

  return compareBySubmissionIdentity(leftSubmission, rightSubmission);
}

function compareCrossOutcomeCandidates(
  leftSubmission: CodeSubmissionRecord,
  leftEvaluation: SubmissionEvaluation,
  rightSubmission: CodeSubmissionRecord,
  rightEvaluation: SubmissionEvaluation,
  requesterEvaluation: SubmissionEvaluation,
): number {
  if (requesterEvaluation.outcome === "pass_all") {
    if (leftEvaluation.failedCount !== rightEvaluation.failedCount) {
      return leftEvaluation.failedCount - rightEvaluation.failedCount;
    }
  }

  if (requesterEvaluation.outcome === "hard_fail") {
    if (leftEvaluation.failedCount !== rightEvaluation.failedCount) {
      return leftEvaluation.failedCount - rightEvaluation.failedCount;
    }
  }

  return compareBySubmissionIdentity(leftSubmission, rightSubmission);
}

function compareBySubmissionIdentity(
  leftSubmission: CodeSubmissionRecord,
  rightSubmission: CodeSubmissionRecord,
): number {
  return leftSubmission.connectionId.localeCompare(rightSubmission.connectionId);
}

function evaluateSubmission(
  submissionRecord: CodeSubmissionRecord | null,
): SubmissionEvaluation {
  const latestResult = submissionRecord?.latestResult;
  const passedCount =
    latestResult?.tests.filter((testResult) => testResult.passed).length ?? 0;
  const failedCount =
    latestResult?.tests.filter((testResult) => !testResult.passed).length ?? 0;

  if (!latestResult) {
    return {
      outcome: "hard_fail",
      passedCount,
      failedCount,
      hardFailReason: "missing_result",
    };
  }

  if (!latestResult.compiled) {
    return {
      outcome: "hard_fail",
      passedCount,
      failedCount,
      hardFailReason: "compilation_error",
    };
  }

  if (latestResult.runtimeError) {
    return {
      outcome: "hard_fail",
      passedCount,
      failedCount,
      hardFailReason: "runtime_error",
    };
  }

  if (latestResult.timeout) {
    return {
      outcome: "hard_fail",
      passedCount,
      failedCount,
      hardFailReason: "timeout",
    };
  }

  if (failedCount === 0) {
    return {
      outcome: "pass_all",
      passedCount,
      failedCount,
      hardFailReason: null,
    };
  }

  return {
    outcome: "partial_fail",
    passedCount,
    failedCount,
    hardFailReason: null,
  };
}

function getOutcomePreferences(
  outcome: SubmissionOutcome,
): SubmissionOutcome[] {
  if (outcome === "pass_all") {
    return ["partial_fail", "hard_fail", "pass_all"];
  }

  if (outcome === "partial_fail") {
    return ["pass_all", "hard_fail", "partial_fail"];
  }

  return ["pass_all", "partial_fail", "hard_fail"];
}

function buildPeerGroups(
  submissions: CodeSubmissionRecord[],
): CodeSubmissionRecord[][] {
  const passAllSubmissions: CodeSubmissionRecord[] = [];
  const partialFailSubmissions: CodeSubmissionRecord[] = [];
  const hardFailSubmissions: CodeSubmissionRecord[] = [];

  for (const submission of submissions) {
    const evaluation = evaluateSubmission(submission);

    if (evaluation.outcome === "pass_all") {
      passAllSubmissions.push(submission);
      continue;
    }

    if (evaluation.outcome === "partial_fail") {
      partialFailSubmissions.push(submission);
      continue;
    }

    hardFailSubmissions.push(submission);
  }

  passAllSubmissions.sort(compareBySubmissionIdentity);
  partialFailSubmissions.sort(compareBySubmissionIdentity);
  hardFailSubmissions.sort(compareBySubmissionIdentity);

  const groups: CodeSubmissionRecord[][] = [];

  pairBuckets(groups, passAllSubmissions, partialFailSubmissions);
  pairBuckets(groups, passAllSubmissions, hardFailSubmissions);
  pairBuckets(groups, partialFailSubmissions, hardFailSubmissions);
  pairWithinBucket(groups, partialFailSubmissions);
  pairWithinBucket(groups, hardFailSubmissions);
  pairWithinBucket(groups, passAllSubmissions);

  const leftoverSubmissions = [
    ...passAllSubmissions,
    ...partialFailSubmissions,
    ...hardFailSubmissions,
  ];

  if (leftoverSubmissions.length === 1) {
    assignLeftoverSubmission(groups, leftoverSubmissions[0]!);
  }

  return groups;
}

function pairBuckets(
  groups: CodeSubmissionRecord[][],
  primaryBucket: CodeSubmissionRecord[],
  secondaryBucket: CodeSubmissionRecord[],
): void {
  while (primaryBucket.length > 0 && secondaryBucket.length > 0) {
    groups.push([primaryBucket.shift()!, secondaryBucket.shift()!]);
  }
}

function pairWithinBucket(
  groups: CodeSubmissionRecord[][],
  bucket: CodeSubmissionRecord[],
): void {
  while (bucket.length >= 2) {
    groups.push([bucket.shift()!, bucket.shift()!]);
  }
}

function assignLeftoverSubmission(
  groups: CodeSubmissionRecord[][],
  leftoverSubmission: CodeSubmissionRecord,
): void {
  if (groups.length === 0) {
    groups.push([leftoverSubmission]);
    return;
  }

  const leftoverEvaluation = evaluateSubmission(leftoverSubmission);
  let bestGroupIndex = 0;
  let bestGroupScore = Number.POSITIVE_INFINITY;

  groups.forEach((group, groupIndex) => {
    const groupScore = scoreGroupForLeftover(group, leftoverEvaluation);

    if (groupScore < bestGroupScore) {
      bestGroupScore = groupScore;
      bestGroupIndex = groupIndex;
    }
  });

  groups[bestGroupIndex] = [...groups[bestGroupIndex]!, leftoverSubmission];
}

function scoreGroupForLeftover(
  group: CodeSubmissionRecord[],
  leftoverEvaluation: SubmissionEvaluation,
): number {
  const preferredOutcomes = getOutcomePreferences(leftoverEvaluation.outcome);
  const sizePenalty = group.length > 2 ? 1000 : group.length * 100;
  const preferencePenalty = group.reduce((total, submissionRecord) => {
    const groupOutcome = evaluateSubmission(submissionRecord).outcome;
    return total + preferredOutcomes.indexOf(groupOutcome);
  }, 0);

  return sizePenalty + preferencePenalty;
}
