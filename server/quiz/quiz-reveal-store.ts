export interface QuizRevealStateSnapshot {
  activityId: string;
  revealed: boolean;
  updatedAt: number;
}

export class QuizRevealStore {
  private readonly revealStateByActivityId = new Map<string, boolean>();

  setRevealState(
    activityId: string,
    revealed: boolean
  ): QuizRevealStateSnapshot {
    this.revealStateByActivityId.set(activityId, revealed);

    return {
      activityId,
      revealed,
      updatedAt: Date.now(),
    }
  }

  getRevealState(activityId: string): QuizRevealStateSnapshot {
    const revealed = this.revealStateByActivityId.get(activityId) ?? false;

    return {
      activityId,
      revealed,
      updatedAt: Date.now(),
    }
  }
}