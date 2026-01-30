import { describe, expect, it } from "vitest";

import { QuizService } from "../quiz-service.js";
import { QuizStore } from "../quiz-store.js";

describe("QuizService", () => {
  it("returns both submission acknowledgement and aggregate message", () => {
    const quizService = new QuizService(new QuizStore());

    const submissionResult = quizService.submitAnswer(
      "quiz_scope_01",
      "student-1",
      "A",
    );

    expect(submissionResult.submissionAckMessage.type).toBe(
      "quiz_submission_ack",
    );
    expect(submissionResult.submissionAckMessage.payload.activityId).toBe(
      "quiz_scope_01",
    );
    expect(submissionResult.submissionAckMessage.payload.answer).toBe("A");

    expect(submissionResult.quizAggregateMessage.type).toBe("quiz_aggregate");
    expect(submissionResult.quizAggregateMessage.payload.activityId).toBe(
      "quiz_scope_01",
    );
    expect(submissionResult.quizAggregateMessage.payload.totalSubmissions).toBe(
      1,
    );
    expect(submissionResult.quizAggregateMessage.payload.distribution).toEqual({
      A: 1,
    });
  });

  it("returns updated aggregate data after multiple submissions", () => {
    const quizService = new QuizService(new QuizStore());

    quizService.submitAnswer("quiz_scope_01", "student-1", "A");
    const submissionResult = quizService.submitAnswer(
      "quiz_scope_01",
      "student-2",
      "A",
    );

    expect(submissionResult.quizAggregateMessage.payload.totalSubmissions).toBe(
      2,
    );
    expect(submissionResult.quizAggregateMessage.payload.distribution).toEqual({
      A: 2,
    });
  });
});