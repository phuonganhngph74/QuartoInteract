export interface QuizAggregateSnapshot {
  activityId: string;
  totalSubmissions: number;
  distribution: Record<string, number>;
  updatedAt: number;
}

type ConnectionAnswerMap = Map<string, string>;

export class QuizStore {
  private readonly answerByActivityId = new Map<string, ConnectionAnswerMap>();

  resetActivity(activityId: string): void {
    this.answerByActivityId.delete(activityId);
  }

  resetAll(): void {
    this.answerByActivityId.clear();
  }

  submitAnswer(
    activityId: string,
    connectionId: string,
    answer: string,
  ): QuizAggregateSnapshot {
    const connectionAnswers =
      this.answerByActivityId.get(activityId) ?? new Map<string, string>();
    connectionAnswers.set(connectionId, answer);
    this.answerByActivityId.set(activityId, connectionAnswers);

    return this.getAggregateSnapshot(activityId);
  }

  getAggregateSnapshot(activityId: string): QuizAggregateSnapshot {
    const connectionAnswers =
      this.answerByActivityId.get(activityId) ?? new Map<string, string>();
    const distribution: Record<string, number> = {};

    for (const submittedAnswer of connectionAnswers.values()) {
      distribution[submittedAnswer] = (distribution[submittedAnswer] ?? 0) + 1;
    }

    return {
      activityId,
      totalSubmissions: connectionAnswers.size,
      distribution,
      updatedAt: Date.now(),
    };
  }

  getAllAggregateSnapshots(): QuizAggregateSnapshot[] {
    return Array.from(this.answerByActivityId.keys())
      .map((activityId) => this.getAggregateSnapshot(activityId))
      .sort((left, right) => left.activityId.localeCompare(right.activityId));
  }
}
