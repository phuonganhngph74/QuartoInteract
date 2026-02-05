import { QuizStore } from "../quiz/quiz-store.js";
import { ActivityRegistry } from "./activity-registry.js";
import { ActivityStateSnapshot, ActivityType } from "./activity-types.js";
import { SessionStateSnapshot } from "./session-state.js";

export class SessionStateManager {
  constructor(
    private readonly activityRegistry: ActivityRegistry,
    private readonly quizStore: QuizStore,
  ) {}

  ensureActivityRegistered(
    activityId: string,
    type: ActivityType,
  ): ActivityStateSnapshot {
    return this.activityRegistry.ensureActivity(activityId, type);
  }

  updateActivityRevealState(
    activityId: string,
    type: ActivityType,
    revealed: boolean,
  ): ActivityStateSnapshot {
    return this.activityRegistry.setRevealState(activityId, type, revealed);
  }

  createSessionStateSnapshot(): SessionStateSnapshot {
    return {
      activities: this.activityRegistry.getAllActivitySnapshots(),
      quizActivities: this.quizStore.getAllAggregateSnapshots(),
      serverTime: Date.now(),
    };
  }
}
