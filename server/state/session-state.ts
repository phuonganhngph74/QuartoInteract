import type { QuizAggregateSnapshot } from "../quiz/quiz-store.js";
import type { ActivityStateSnapshot } from "./activity-types.js";

export interface SessionStateSnapshot {
  activities: ActivityStateSnapshot[];
  quizActivities: QuizAggregateSnapshot[];
  serverTime: number;
}
