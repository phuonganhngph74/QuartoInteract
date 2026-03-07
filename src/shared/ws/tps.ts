import { ActivityType } from "./base.js";

export type ActivityPhase = "INACTIVE" | "THINK" | "PAIR" | "SHARE" | "DONE";

export interface PhaseUpdatePayload {
  activityId: string;
  activityType: ActivityType;
  phase: ActivityPhase;
}

export interface PhaseUpdateMessage {
  type: "phase_update";
  payload: PhaseUpdatePayload;
}

export interface PhaseChangePayload {
  activityId: string;
  activityType: ActivityType;
  phase: ActivityPhase;
  changedAt: number;
}

export interface PhaseChangeMessage {
  type: "phase_change";
  payload: PhaseChangePayload;
}

export function isPhaseUpdateMessage(
  value: unknown,
): value is PhaseUpdateMessage {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const candidate = value as Partial<PhaseUpdateMessage>;

  if (candidate.type !== "phase_update") {
    return false;
  }

  if (typeof candidate.payload !== "object" || candidate.payload === null) {
    return false;
  }

  const payload = candidate.payload as Partial<PhaseUpdatePayload>;

  return (
    typeof payload.activityId === "string" &&
    payload.activityId.length > 0 &&
    isActivityType(payload.activityType) &&
    isActivityPhase(payload.phase)
  );
}

export function isActivityPhase(value: unknown): value is ActivityPhase {
  return (
    value === "INACTIVE" ||
    value === "THINK" ||
    value === "PAIR" ||
    value === "SHARE" ||
    value === "DONE"
  );
}

export function isActivityType(value: unknown): value is ActivityType {
  return value === "quiz" || value === "poll" || value === "code";
}
