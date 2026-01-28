import { QuizRevealStateMessage } from "../../src/shared/ws/quiz.js";
import { QuizRevealStore } from "./quiz-reveal-store.js";

export class QuizRevealService {
  constructor(private readonly quizRevealStore: QuizRevealStore) {}

  setRevealState(
    activityId: string,
    revealed: boolean,
  ): QuizRevealStateMessage {
    const revealStateSnapshot = this.quizRevealStore.setRevealState(
      activityId,
      revealed,
    );
    return {
      type: "quiz_reveal_state",
      payload: {
        activityId: revealStateSnapshot.activityId,
        revealed: revealStateSnapshot.revealed,
        updatedAt: revealStateSnapshot.updatedAt,
      },
    };
  }
}
