import type { ActivityStateSnapshot } from "./activity-types.js";

export interface SessionStateSnapshot {
  activities: ActivityStateSnapshot[];
  serverTime: number;
}