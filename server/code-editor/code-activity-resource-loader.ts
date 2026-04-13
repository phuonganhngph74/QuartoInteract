import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { getResolvedCodeActivityDefinition } from "../activities/activity-manifest-loader.js";
import { resolveDefaultLessonId } from "../lessons/lesson-catalog.js";
import { resolveProjectRootPath } from "../project-root.js";

const currentFilePath = fileURLToPath(import.meta.url);
const currentDirectoryPath = path.dirname(currentFilePath);
const projectRootPath = resolveProjectRootPath(currentDirectoryPath);

export interface ResolvedCodeActivityResources {
  activityId: string;
  title: string;
  prompt: string;
  starterTemplate: string;
  harnessSource: string;
  timeoutMs: number;
  peerPreviewLimit: number;
}

export function resolveCodeActivityResources(
  lessonIdOrActivityId: string,
  maybeActivityId?: string,
): ResolvedCodeActivityResources | null {
  const lessonId = maybeActivityId
    ? lessonIdOrActivityId
    : (resolveDefaultLessonId() ?? "");
  const activityId = maybeActivityId ?? lessonIdOrActivityId;
  const activityDefinition = getResolvedCodeActivityDefinition(
    lessonId,
    activityId,
  );

  if (!activityDefinition) {
    return null;
  }

  const starterTemplate = readProjectRelativeTextFile(
    lessonId,
    activityDefinition.starterFile,
  );
  const harnessSource = readProjectRelativeTextFile(
    lessonId,
    activityDefinition.harnessFile,
  );

  return {
    activityId: activityDefinition.activityId,
    title: activityDefinition.title,
    prompt: activityDefinition.prompt,
    starterTemplate,
    harnessSource,
    timeoutMs: activityDefinition.timeoutMs,
    peerPreviewLimit: activityDefinition.peerPreviewLimit,
  };
}

function readProjectRelativeTextFile(
  lessonId: string,
  projectRelativePath: string,
): string {
  const absoluteFilePath = resolveProjectOrSlideRelativePath(
    lessonId,
    projectRelativePath,
  );

  return readFileSync(absoluteFilePath, "utf8");
}

function resolveProjectOrSlideRelativePath(
  lessonId: string,
  projectRelativePath: string,
): string {
  const projectRelativeFilePath = path.join(projectRootPath, projectRelativePath);

  if (existsSync(projectRelativeFilePath)) {
    return projectRelativeFilePath;
  }

  const lessonRelativeFilePath = path.join(
    projectRootPath,
    "src",
    "lessons",
    lessonId,
    projectRelativePath,
  );

  if (existsSync(lessonRelativeFilePath)) {
    return lessonRelativeFilePath;
  }

  return path.join(projectRootPath, "src", "slides", projectRelativePath);
}
