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

const currentFilePath = fileURLToPath(import.meta.url);
const currentDirectoryPath = path.dirname(currentFilePath);
const projectRootPath = path.resolve(currentDirectoryPath, "..", "..");
const manifestFilePath = path.join(projectRootPath, "generated", "activity-manifest.json");
const emptyManifestDocument: ActivityManifestDocument = {
  generatedAt: 0,
  activities: [],
};

export function readActivityManifestDocument(): ActivityManifestDocument {
  let rawManifest: string;

  try {
    rawManifest = readFileSync(manifestFilePath, "utf8");
  } catch (error) {
    if (isMissingManifestError(error)) {
      return emptyManifestDocument;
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
  activityId: string,
): ResolvedActivityDefinition | null {
  const manifestDocument = readActivityManifestDocument();
  return getResolvedActivityDefinitionById(manifestDocument, activityId);
}

export function getResolvedCodeActivityDefinition(
  activityId: string,
): ResolvedCodeActivityDefinition | null {
  const manifestDocument = readActivityManifestDocument();
  return getResolvedCodeActivityDefinitionById(manifestDocument, activityId);
}

export function getResolvedActivityNavigationMetadata(): Array<{
  activityId: string;
  activityType: ResolvedActivityDefinition["activityType"];
  title: string;
  subtitle: string;
  order: number;
}> {
  const manifestDocument = readActivityManifestDocument();

  return manifestDocument.activities.map((activityDefinition, index) => ({
    activityId: activityDefinition.activityId,
    activityType: activityDefinition.activityType,
    title: activityDefinition.title,
    subtitle: activityDefinition.slideLabel,
    order: (index + 1) * 10,
  }));
}

function isMissingManifestError(error: unknown): error is NodeJS.ErrnoException {
  return error instanceof Error && "code" in error && error.code === "ENOENT";
}
