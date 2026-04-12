import type { ActivityType } from "./ws/base.js";

export type DeclarativeActivityType = ActivityType;

export interface BaseActivityDefinition {
  activityId: string;
  activityType: DeclarativeActivityType;
  title: string;
  slideLabel: string;
  prompt: string;
}

export interface ChoiceOptionDefinition {
  value: string;
  label: string;
}

export interface QuizActivityDefinition extends BaseActivityDefinition {
  activityType: "quiz";
  options: ChoiceOptionDefinition[];
  revealMode: "teacher_controlled";
  correctAnswer?: string;
}

export interface PollActivityDefinition extends BaseActivityDefinition {
  activityType: "poll";
  options: ChoiceOptionDefinition[];
}

export interface JavaCodeTestCaseDefinition {
  name: string;
  arguments: string[];
  expected: string;
}

export interface CodeActivityDefinition extends BaseActivityDefinition {
  activityType: "code";
  language: "java";
  starterTemplate: string;
  peerPreviewLimit: number;
  evaluation: {
    className: string;
    methodName: string;
    timeoutMs: number;
    tests: JavaCodeTestCaseDefinition[];
  };
}

export type DeclarativeActivityDefinition =
  | QuizActivityDefinition
  | PollActivityDefinition
  | CodeActivityDefinition;

export function assertUniqueActivityIds(
  definitions: readonly DeclarativeActivityDefinition[],
): void {
  const seenIds = new Set<string>();

  for (const definition of definitions) {
    if (seenIds.has(definition.activityId)) {
      throw new Error(`Duplicate activityId found: ${definition.activityId}`);
    }
    seenIds.add(definition.activityId);
  }
}

export const assertUniquieActivityIds = assertUniqueActivityIds;

export function getActivityDefinitionById(
  definitions: readonly DeclarativeActivityDefinition[],
  activityId: string,
): DeclarativeActivityDefinition | null {
  return (
    definitions.find((definition) => definition.activityId === activityId) ||
    null
  );
}

export function getCodeActivityDefinitions(
  definitions: readonly DeclarativeActivityDefinition[],
): CodeActivityDefinition[] {
  return definitions.filter(
    (definition): definition is CodeActivityDefinition =>
      definition.activityType === "code",
  );
}
