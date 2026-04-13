import { isActivityType } from "./tps.js";

export type ResetScope = "activity" | "all";

export interface ActivityResetPayload {
  scope: ResetScope;
  activityId?: string;
  activityType?: "quiz" | "poll" | "code";
}

export interface ActivityResetMessage {
  type: "activity_reset";
  payload: ActivityResetPayload;
}

export function isActivityResetMessage(
  value: unknown,
): value is ActivityResetMessage {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const candidate = value as Partial<ActivityResetMessage>;

  if (candidate.type !== "activity_reset") {
    return false;
  }

  if (typeof candidate.payload !== "object" || candidate.payload === null) {
    return false;
  }

  const payload = candidate.payload as Partial<ActivityResetPayload>;

  if (payload.scope === "all") {
    return true;
  }

  return (
    payload.scope === "activity" &&
    typeof payload.activityId === "string" &&
    payload.activityId.length > 0 &&
    isActivityType(payload.activityType)
  );
}
