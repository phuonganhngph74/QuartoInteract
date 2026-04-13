export type DeclarativeActivityType = "quiz" | "poll" | "code";

export interface ChoiceOptionDefinition {
  value: string;
  label: string;
}

export interface BaseResolvedActivityDefinition {
  activityId: string;
  activityType: DeclarativeActivityType;
  title: string;
  slideLabel: string;
  prompt: string;
  contextCode?: string;
  contextCodeLanguage?: "java";
}

export interface ResolvedQuizActivityDefinition
  extends BaseResolvedActivityDefinition {
  activityType: "quiz";
  options: ChoiceOptionDefinition[];
  revealMode: "teacher_controlled";
  correctAnswer?: string;
}

export interface ResolvedPollActivityDefinition
  extends BaseResolvedActivityDefinition {
  activityType: "poll";
  options: ChoiceOptionDefinition[];
}

export interface ResolvedCodeActivityDefinition
  extends BaseResolvedActivityDefinition {
  activityType: "code";
  language: "java";
  starterFile: string;
  harnessFile: string;
  timeoutMs: number;
  peerPreviewLimit: number;
}

export type ResolvedActivityDefinition =
  | ResolvedQuizActivityDefinition
  | ResolvedPollActivityDefinition
  | ResolvedCodeActivityDefinition;

export interface ActivityManifestDocument {
  lessonId?: string;
  generatedAt: number;
  activities: ResolvedActivityDefinition[];
}

export function isActivityManifestDocument(
  value: unknown,
): value is ActivityManifestDocument {
  if (!isObjectRecord(value)) {
    return false;
  }

  if (typeof value.generatedAt !== "number") {
    return false;
  }

  if (!Array.isArray(value.activities)) {
    return false;
  }

  return value.activities.every(isResolvedActivityDefinition);
}

export function isResolvedActivityDefinition(
  value: unknown,
): value is ResolvedActivityDefinition {
  if (!isObjectRecord(value)) {
    return false;
  }

  if (
    typeof value.activityId !== "string" ||
    typeof value.activityType !== "string" ||
    typeof value.title !== "string" ||
    typeof value.slideLabel !== "string" ||
    typeof value.prompt !== "string"
  ) {
    return false;
  }

  if (value.activityType === "quiz") {
    return (
      Array.isArray(value.options) &&
      value.options.every(isChoiceOptionDefinition) &&
      value.revealMode === "teacher_controlled" &&
      (value.correctAnswer === undefined ||
        typeof value.correctAnswer === "string")
    );
  }

  if (
    (value.contextCode !== undefined &&
      typeof value.contextCode !== "string") ||
    (value.contextCodeLanguage !== undefined &&
      value.contextCodeLanguage !== "java")
  ) {
    return false;
  }

  if (value.activityType === "poll") {
    return Array.isArray(value.options) && value.options.every(isChoiceOptionDefinition);
  }

  if (value.activityType === "code") {
    return (
      value.language === "java" &&
      typeof value.starterFile === "string" &&
      typeof value.harnessFile === "string" &&
      typeof value.timeoutMs === "number" &&
      typeof value.peerPreviewLimit === "number"
    );
  }

  return false;
}

export function getResolvedActivityDefinitionById(
  manifestDocument: ActivityManifestDocument,
  activityId: string,
): ResolvedActivityDefinition | null {
  return (
    manifestDocument.activities.find(
      (activityDefinition) => activityDefinition.activityId === activityId,
    ) ?? null
  );
}

export function getResolvedCodeActivityDefinitionById(
  manifestDocument: ActivityManifestDocument,
  activityId: string,
): ResolvedCodeActivityDefinition | null {
  const definition = getResolvedActivityDefinitionById(
    manifestDocument,
    activityId,
  );

  if (!definition || definition.activityType !== "code") {
    return null;
  }

  return definition;
}

function isChoiceOptionDefinition(
  value: unknown,
): value is ChoiceOptionDefinition {
  return (
    isObjectRecord(value) &&
    typeof value.value === "string" &&
    typeof value.label === "string"
  );
}

function isObjectRecord(
  value: unknown,
): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
