import { describe, expect, it } from "vitest";

import { QuizStore } from "../quiz-store.js";

describe("QuizStore", () => {
  it("creates an aggregate for the first submission", () => {
    const quizStore = new QuizStore();

    const aggregateSnapshot = quizStore.submitAnswer(
      "quiz_scope_01",
      "student-1",
      "A",
    );

    expect(aggregateSnapshot.activityId).toBe("quiz_scope_01");
    expect(aggregateSnapshot.totalSubmissions).toBe(1);
    expect(aggregateSnapshot.distribution).toEqual({
      A: 1,
    });
  });

  it("aggregates answers across multiple student connections", () => {
    const quizStore = new QuizStore();

    quizStore.submitAnswer("quiz_scope_01", "student-1", "A");
    const aggregateSnapshot = quizStore.submitAnswer(
      "quiz_scope_01",
      "student-2",
      "B",
    );

    expect(aggregateSnapshot.totalSubmissions).toBe(2);
    expect(aggregateSnapshot.distribution).toEqual({
      A: 1,
      B: 1,
    });
  });

  it("overwrites the previous answer of the same student connection", () => {
    const quizStore = new QuizStore();

    quizStore.submitAnswer("quiz_scope_01", "student-1", "A");
    const aggregateSnapshot = quizStore.submitAnswer(
      "quiz_scope_01",
      "student-1",
      "C",
    );

    expect(aggregateSnapshot.totalSubmissions).toBe(1);
    expect(aggregateSnapshot.distribution).toEqual({
      C: 1,
    });
  });

  it("returns all aggregate snapshots across activities", () => {
    const quizStore = new QuizStore();

    quizStore.submitAnswer("quiz_scope_01", "student-1", "A");
    quizStore.submitAnswer("quiz_scope_02", "student-2", "B");

    const aggregateSnapshots = quizStore.getAllAggregateSnapshots();

    expect(aggregateSnapshots).toHaveLength(2);
    expect(aggregateSnapshots.map((snapshot) => snapshot.activityId)).toEqual([
      "quiz_scope_01",
      "quiz_scope_02",
    ]);
  });
});