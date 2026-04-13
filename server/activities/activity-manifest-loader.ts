import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  getResolvedActivityDefinitionById,
  getResolvedCodeActivityDefinitionById,
  isActivityManifestDocument,
  type ActivityManifestDocument,
  type ResolvedActivityDefinition,
  type ResolvedCodeActivityDefinition,
} from "../../src/shared/authoring/activity-schema.js";
import { resolveDefaultLessonId } from "../lessons/lesson-catalog.js";
import { resolveProjectRootPath } from "../project-root.js";

const currentFilePath = fileURLToPath(import.meta.url);
const currentDirectoryPath = path.dirname(currentFilePath);
const projectRootPath = resolveProjectRootPath(currentDirectoryPath);
const emptyManifestDocument: ActivityManifestDocument = {
  lessonId: "",
  generatedAt: 0,
  activities: [],
};

export function readActivityManifestDocument(
  lessonId = resolveFallbackLessonId(),
): ActivityManifestDocument {
  let rawManifest: string;

  try {
    rawManifest = readFileSync(getManifestFilePath(lessonId), "utf8");
  } catch (error) {
    if (isMissingManifestError(error)) {
      return {
        ...emptyManifestDocument,
        lessonId,
      };
    }

    throw error;
  }

  const parsedManifest = JSON.parse(rawManifest) as unknown;

  if (!isActivityManifestDocument(parsedManifest)) {
    throw new Error(
      "The generated activity manifest does not match the expected schema.",
    );
  }

  return parsedManifest;
}

export function getResolvedActivityDefinition(
  lessonIdOrActivityId: string,
  maybeActivityId?: string,
): ResolvedActivityDefinition | null {
  const lessonId = maybeActivityId
    ? lessonIdOrActivityId
    : resolveFallbackLessonId();
  const activityId = maybeActivityId ?? lessonIdOrActivityId;
  const manifestDocument = readActivityManifestDocument(lessonId);

  return getResolvedActivityDefinitionById(manifestDocument, activityId);
}

export function getResolvedCodeActivityDefinition(
  lessonIdOrActivityId: string,
  maybeActivityId?: string,
): ResolvedCodeActivityDefinition | null {
  const lessonId = maybeActivityId
    ? lessonIdOrActivityId
    : resolveFallbackLessonId();
  const activityId = maybeActivityId ?? lessonIdOrActivityId;
  const manifestDocument = readActivityManifestDocument(lessonId);

  return getResolvedCodeActivityDefinitionById(manifestDocument, activityId);
}

export function getResolvedActivityNavigationMetadata(
  lessonId = resolveFallbackLessonId(),
): Array<{
  activityId: string;
  activityType: ResolvedActivityDefinition["activityType"];
  title: string;
  subtitle: string;
  order: number;
}> {
  const manifestDocument = readActivityManifestDocument(lessonId);

  return manifestDocument.activities.map((activityDefinition, index) => ({
    activityId: activityDefinition.activityId,
    activityType: activityDefinition.activityType,
    title: activityDefinition.title,
    subtitle: activityDefinition.slideLabel,
    order: (index + 1) * 10,
  }));
}

function getManifestFilePath(lessonId: string): string {
  return path.join(
    projectRootPath,
    "generated",
    "lessons",
    lessonId,
    "activity-manifest.json",
  );
}

function resolveFallbackLessonId(): string {
  return resolveDefaultLessonId() ?? "";
}

function isMissingManifestError(error: unknown): error is NodeJS.ErrnoException {
  return error instanceof Error && "code" in error && error.code === "ENOENT";
}
