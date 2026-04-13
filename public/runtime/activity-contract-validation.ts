import { getLessonRouteInfo } from "./lesson-path.js";

interface GeneratedManifestActivity {
  activityId: string;
  activityType: string;
}

interface GeneratedManifestDocument {
  activities: GeneratedManifestActivity[];
}

export async function validateRenderedActivityContract(): Promise<void> {
  const { lessonId } = getLessonRouteInfo();
  const renderedActivityElements = Array.from(
    document.querySelectorAll<HTMLElement>(
      "[data-qi-activity-id][data-qi-activity-type]",
    ),
  );

  const renderedActivityIds = new Set<string>();

  for (const activityElement of renderedActivityElements) {
    const activityId = activityElement.dataset.qiActivityId ?? "";
    const activityType = activityElement.dataset.qiActivityType ?? "";

    renderedActivityIds.add(activityId);

    if (!activityId || !activityType) {
      console.warn(
        "[QuartoInteract] A rendered activity is missing a stable runtime contract attribute.",
      );
    }
  }

  try {
    const response = await fetch(
      `/generated/lessons/${encodeURIComponent(lessonId)}/activity-manifest.json`,
    );

    if (!response.ok) {
      console.warn(
        "[QuartoInteract] Could not load the generated activity manifest for runtime validation.",
      );
      return;
    }

    const manifestDocument =
      (await response.json()) as GeneratedManifestDocument;

    for (const activityDefinition of manifestDocument.activities ?? []) {
      if (!renderedActivityIds.has(activityDefinition.activityId)) {
        console.warn(
          `[QuartoInteract] The generated manifest contains "${activityDefinition.activityId}" but no rendered activity was found in the current deck.`,
        );
      }
    }
  } catch {
    console.warn(
      "[QuartoInteract] Runtime validation skipped because the generated manifest could not be read.",
    );
  }
}
