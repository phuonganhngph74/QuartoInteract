export interface PollAggregateSnapshot {
  activityId: string;
  totalSubmissions: number;
  distribution: Record<string, number>;
  updatedAt: number;
}

type ConnectionAnswerMap = Map<string, string>;

export class PollStore {
  private readonly answersByActivityId = new Map<string, ConnectionAnswerMap>();

  resetActivity(activityId: string): void {
    this.answersByActivityId.delete(activityId);
  }

  resetAll(): void {
    this.answersByActivityId.clear();
  }

  submitAnswer(
    activityId: string,
    connectionId: string,
    answer: string,
  ): PollAggregateSnapshot {
    const connectionAnswers =
      this.answersByActivityId.get(activityId) ?? new Map<string, string>();
    connectionAnswers.set(connectionId, answer);
    this.answersByActivityId.set(activityId, connectionAnswers);
    return this.getAggregateSnapshot(activityId);
  }

  getAggregateSnapshot(activityId: string): PollAggregateSnapshot {
    const connectionAnswers =
      this.answersByActivityId.get(activityId) ?? new Map<string, string>();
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

  getAllAggregateSnapshots(): PollAggregateSnapshot[] {
    return Array.from(this.answersByActivityId.keys())
      .map((activityId) => this.getAggregateSnapshot(activityId))
      .sort((left, right) => left.activityId.localeCompare(right.activityId));
  }
}
