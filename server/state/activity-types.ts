import { SharedSubmissionPreview } from "../../src/shared/ws/share.js";
import { ActivityTimerStatePayload } from "../../src/shared/ws/timer.js";
import { ActivityPhase } from "../../src/shared/ws/tps.js";

export type ActivityType = "quiz" | "poll" | "code";

export interface ActivityRevealStateSnapshot {
  revealed: boolean;
  updatedAt: number | null;
}

export interface ActivityStateSnapshot {
  activityId: string;
  type: ActivityType;
  createdAt: number;
  phase: ActivityPhase;
  phaseUpdatedAt: number | null;
  timer: ActivityTimerStatePayload;
  pinnedSubmission: SharedSubmissionPreview | null;
  pinnedSubmissionUpdatedAt: number | null;
  revealState: ActivityRevealStateSnapshot;
}
