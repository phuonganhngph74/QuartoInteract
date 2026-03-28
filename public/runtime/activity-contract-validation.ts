import {
  getLectureActivityDefinition,
  lectureActivityCatalog,
} from "../../src/shared/activity-catalog.js";

export function validateRenderedActivityContract(): void {
  const renderedActivityElements = Array.from(
    document.querySelectorAll<HTMLElement>("[data-qi-activity-id][data-qi-activity-type]"),
  );

  const renderedActivityIds = new Set<string>();

  for (const activityElement of renderedActivityElements) {
    const activityId = activityElement.dataset.qiActivityId ?? "";
    const activityType = activityElement.dataset.qiActivityType ?? "";

    renderedActivityIds.add(activityId);

    const catalogDefinition = getLectureActivityDefinition(activityId);

    if (!catalogDefinition) {
      console.warn(
        `[QuartoInteract] Rendered activity "${activityId}" is not registered in the declarative lecture catalog.`,
      );
      continue;
    }

    if (catalogDefinition.activityType !== activityType) {
      console.warn(
        `[QuartoInteract] Activity type mismatch for "${activityId}". ` +
          `Deck markup says "${activityType}", catalog says "${catalogDefinition.activityType}".`,
      );
    }
  }

  for (const catalogDefinition of lectureActivityCatalog) {
    if (!renderedActivityIds.has(catalogDefinition.activityId)) {
      console.warn(
        `[QuartoInteract] Declarative activity "${catalogDefinition.activityId}" exists in the shared catalog but was not rendered in the current deck.`,
      );
    }
  }
}