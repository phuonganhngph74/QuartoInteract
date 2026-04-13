import { SharedSubmissionPreview } from "../../src/shared/ws/share.js";
import { TimerAction } from "../../src/shared/ws/timer.js";
import { ActivityPhase } from "../../src/shared/ws/tps.js";
import { CodeSubmissionStore } from "../code-editor/code-submission-store.js";
import { PollStore } from "../poll/poll-store.js";
import { QuizStore } from "../quiz/quiz-store.js";
import { ActivityRegistry } from "./activity-registry.js";
import { ActivityStateSnapshot, ActivityType } from "./activity-types.js";
import { SessionStateSnapshot } from "./session-state.js";

export class SessionStateManager {
  constructor(
    private readonly activityRegistry: ActivityRegistry,
    private readonly quizStore: QuizStore,
    private readonly pollStore: PollStore,
    private readonly codeSubmissionStore: CodeSubmissionStore,
  ) {}

  ensureActivityRegistered(
    activityId: string,
    type: ActivityType,
  ): ActivityStateSnapshot {
    return this.activityRegistry.ensureActivity(activityId, type);
  }

  getActivitySnapshot(activityId: string): ActivityStateSnapshot | null {
    return this.activityRegistry.getActivitySnapshot(activityId);
  }

  updateActivityRevealState(
    activityId: string,
    type: ActivityType,
    revealed: boolean,
  ): ActivityStateSnapshot {
    return this.activityRegistry.setRevealState(activityId, type, revealed);
  }

  updateActivityPhase(
    activityId: string,
    type: ActivityType,
    phase: ActivityPhase,
  ): ActivityStateSnapshot {
    return this.activityRegistry.setPhase(activityId, type, phase);
  }

  updateActivityTimer(
    activityId: string,
    type: ActivityType,
    action: TimerAction,
    durationMs?: number,
  ): ActivityStateSnapshot {
    return this.activityRegistry.updateTimer(
      activityId,
      type,
      action,
      durationMs,
    );
  }

  updatePinnedSubmission(
    activityId: string,
    type: ActivityType,
    pinnedSubmission: SharedSubmissionPreview | null,
  ): ActivityStateSnapshot {
    return this.activityRegistry.updatePinnedSubmission(
      activityId,
      type,
      pinnedSubmission,
    );
  }

  resetActivity(
    activityId: string,
    type: ActivityType,
  ): ActivityStateSnapshot {
    if (type === "quiz") {
      this.quizStore.resetActivity(activityId);
    }

    if (type === "poll") {
      this.pollStore.resetActivity(activityId);
    }

    if (type === "code") {
      this.codeSubmissionStore.resetActivity(activityId);
    }

    return (
      this.activityRegistry.resetActivity(activityId) ??
      this.activityRegistry.ensureActivity(activityId, type)
    );
  }

  resetAllActivities(): ActivityStateSnapshot[] {
    this.quizStore.resetAll();
    this.pollStore.resetAll();
    this.codeSubmissionStore.resetAll();
    return this.activityRegistry.resetAllActivities();
  }

  createSessionStateSnapshot(): SessionStateSnapshot {
    return {
      activities: this.activityRegistry.getAllActivitySnapshots(),
      quizActivities: this.quizStore.getAllAggregateSnapshots(),
      pollActivities: this.pollStore.getAllAggregateSnapshots(),
      codeActivities: this.codeSubmissionStore.getAllSubmissionSummaries(),
      serverTime: Date.now(),
    };
  }
}
