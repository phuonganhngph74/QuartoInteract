import type { ActivityStateSummary } from "../../../src/shared/ws/connect.js";

export function upsertSummaryByActivityId<T extends { activityId: string }>(
  summaries: T[],
  nextSummary: T,
): T[] {
  const existingIndex = summaries.findIndex(
    (summary) => summary.activityId === nextSummary.activityId,
  );

  if (existingIndex < 0) {
    return [...summaries, nextSummary];
  }

  const nextSummaries = [...summaries];
  nextSummaries[existingIndex] = nextSummary;
  return nextSummaries;
}

export function upsertActivityPhase(
  activitySummaries: ActivityStateSummary[],
  activityId: string,
  phase: ActivityStateSummary["phase"],
): ActivityStateSummary[] {
  return activitySummaries.map((activitySummary) =>
    activitySummary.activityId === activityId
      ? {
          ...activitySummary,
          phase,
          phaseUpdatedAt: Date.now(),
        }
      : activitySummary,
  );
}

export function upsertActivityTimer(
  activitySummaries: ActivityStateSummary[],
  activityId: string,
  timer: ActivityStateSummary["timer"],
): ActivityStateSummary[] {
  return activitySummaries.map((activitySummary) =>
    activitySummary.activityId === activityId
      ? {
          ...activitySummary,
          timer,
        }
      : activitySummary,
  );
}

export function upsertPinnedSubmissionState(
  activitySummaries: ActivityStateSummary[],
  activityId: string,
  pinnedSubmission: ActivityStateSummary["pinnedSubmission"],
  updatedAt: number,
): ActivityStateSummary[] {
  return activitySummaries.map((activitySummary) =>
    activitySummary.activityId === activityId
      ? {
          ...activitySummary,
          pinnedSubmission,
          pinnedSubmissionUpdatedAt: updatedAt,
        }
      : activitySummary,
  );
}
