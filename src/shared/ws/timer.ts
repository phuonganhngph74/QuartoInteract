import type { ActivityType } from "./base.js";
import { isActivityType } from "./tps.js";

export type TimerAction = "start" | "stop" | "clear";

export interface ActivityTimerStatePayload {
  running: boolean;
  durationMs: number | null;
  remainingMs: number | null;
  startedAt: number | null;
  endsAt: number | null;
  updatedAt: number | null;
}

export interface TimerUpdatePayload {
  activityId: string;
  activityType: ActivityType;
  action: TimerAction;
  durationMs?: number;
}

export interface TimerUpdateMessage {
  type: "timer_update";
  payload: TimerUpdatePayload;
}

export interface TimerStatePayload {
  activityId: string;
  activityType: ActivityType;
  timer: ActivityTimerStatePayload;
}

export interface TimerStateMessage {
  type: "timer_state";
  payload: TimerStatePayload;
}

export function isTimerUpdateMessage(
  value: unknown,
): value is TimerUpdateMessage {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const candidate = value as Partial<TimerUpdateMessage>;

  if (candidate.type !== "timer_update") {
    return false;
  }

  if (typeof candidate.payload !== "object" || candidate.payload === null) {
    return false;
  }

  const payload = candidate.payload as Partial<TimerUpdatePayload>;

  return (
    typeof payload.activityId === "string" &&
    payload.activityId.length > 0 &&
    isActivityType(payload.activityType) &&
    isTimerAction(payload.action) &&
    (payload.durationMs === undefined || typeof payload.durationMs === "number")
  );
}

function isTimerAction(value: unknown): value is TimerAction {
  return value === "start" || value === "stop" || value === "clear";
}
