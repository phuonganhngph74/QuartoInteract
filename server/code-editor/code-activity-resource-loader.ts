import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { getResolvedCodeActivityDefinition } from "../activities/activity-manifest-loader.js";

const currentFilePath = fileURLToPath(import.meta.url);
const currentDirectoryPath = path.dirname(currentFilePath);
const projectRootPath = path.resolve(currentDirectoryPath, "..", "..");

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
  activityId: string,
): ResolvedCodeActivityResources | null {
  const activityDefinition = getResolvedCodeActivityDefinition(activityId);

  if (!activityDefinition) {
    return null;
  }

  const starterTemplate = readProjectRelativeTextFile(
    activityDefinition.starterFile,
  );
  const harnessSource = readProjectRelativeTextFile(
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

function readProjectRelativeTextFile(projectRelativePath: string): string {
  const absoluteFilePath = resolveProjectOrSlideRelativePath(
    projectRelativePath,
  );

  return readFileSync(absoluteFilePath, "utf8");
}

function resolveProjectOrSlideRelativePath(projectRelativePath: string): string {
  const projectRelativeFilePath = path.join(projectRootPath, projectRelativePath);

  if (existsSync(projectRelativeFilePath)) {
    return projectRelativeFilePath;
  }

  return path.join(projectRootPath, "src", "slides", projectRelativePath);
}
