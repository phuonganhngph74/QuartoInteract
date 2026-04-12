import { ActivityPhase } from "../../src/shared/ws/tps.js";
import { ActivityType } from "../state/activity-types.js";

export function isStudentSubmissionAllowedInPhase(
  activityType: ActivityType,
  phase: ActivityPhase,
): boolean {
  if (
    activityType === "quiz" ||
    activityType === "poll" ||
    activityType === "code"
  ) {
    return phase === "THINK" || phase === "PAIR";
  }
  return false;
}

export function isPeerVisibilityAllowedInPhase(
  activityType: ActivityType,
  phase: ActivityPhase,
): boolean {
  return activityType === "code" && phase === "PAIR";
}

export function isSharePinningAllowedInPhase(
  activityType: ActivityType,
  phase: ActivityPhase
): boolean {
  return activityType === "code" && phase === "SHARE";
}
