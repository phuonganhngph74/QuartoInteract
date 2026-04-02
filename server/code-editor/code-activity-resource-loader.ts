import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { isJavaCodeTestsFileDefinition } from "../../src/shared/authoring/code-tests-schema.js";
import { getResolvedCodeActivityDefinition } from "../activities/activity-manifest-loader.js";

const currentFilePath = fileURLToPath(import.meta.url);
const currentDirectoryPath = path.dirname(currentFilePath);
const projectRootPath = path.resolve(currentDirectoryPath, "..", "..");

export interface ResolvedCodeActivityResources {
  activityId: string;
  title: string;
  prompt: string;
  starterTemplate: string;
  harnessTemplate: string;
  timeoutMs: number;
  peerPreviewLimit: number;
  testsDefinition: {
    className: string;
    methodName: string;
    tests: Array<{
      name: string;
      arguments: string[];
      expected: string;
    }>;
  };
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
  const harnessTemplate = readProjectRelativeTextFile(
    activityDefinition.harnessFile,
  );
  const rawTestsDefinition = readProjectRelativeTextFile(
    activityDefinition.testsFile,
  );
  const parsedTestsDefinition = JSON.parse(rawTestsDefinition) as unknown;

  if (!isJavaCodeTestsFileDefinition(parsedTestsDefinition)) {
    throw new Error(
      `The code tests file for "${activityId}" does not match the expected schema.`,
    );
  }

  return {
    activityId: activityDefinition.activityId,
    title: activityDefinition.title,
    prompt: activityDefinition.prompt,
    starterTemplate,
    harnessTemplate,
    timeoutMs: activityDefinition.timeoutMs,
    peerPreviewLimit: activityDefinition.peerPreviewLimit,
    testsDefinition: parsedTestsDefinition,
  };
}

function readProjectRelativeTextFile(projectRelativePath: string): string {
  const absoluteFilePath = path.join(projectRootPath, projectRelativePath);
  return readFileSync(absoluteFilePath, "utf8");
}