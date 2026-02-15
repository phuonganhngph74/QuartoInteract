import { CodeActivityStateSummary } from "../../src/shared/ws/code-editor.js";
import { PollAggregateSnapshot } from "../poll/poll-store.js";
import type { QuizAggregateSnapshot } from "../quiz/quiz-store.js";
import type { ActivityStateSnapshot } from "./activity-types.js";

export interface SessionStateSnapshot {
  activities: ActivityStateSnapshot[];
  quizActivities: QuizAggregateSnapshot[];
  pollActivities: PollAggregateSnapshot[];
  codeActivities: CodeActivityStateSummary[];
  serverTime: number;
}
